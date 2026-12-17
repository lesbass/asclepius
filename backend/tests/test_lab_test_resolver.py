"""Distinct analytes must never share a canonical lab test."""

import asyncio

import aiosqlite

from asclepius.normalization.auto_merge import _split_incompatible_lab_merges
from asclepius.normalization.resolver import AliasCache, resolve_diagnosis, resolve_extraction


def _resolve(*rows):
    async def run():
        async with aiosqlite.connect(":memory:") as db:
            await db.executescript(
                """CREATE TABLE norm_lab_tests (id INTEGER PRIMARY KEY,
                     canonical_code TEXT UNIQUE, canonical_display TEXT, unit_preferred TEXT);
                   CREATE TABLE norm_lab_test_aliases (id INTEGER PRIMARY KEY,
                     norm_lab_test_id INTEGER, alias TEXT UNIQUE, auto_mapped BOOLEAN);"""
            )
            labs = [{"test_name_original": n, "sample_type": s} for n, s in rows]
            await resolve_extraction(db, {"lab_results": labs})
            return [lab["norm_lab_test_id"] for lab in labs]

    return asyncio.run(run())


def test_similar_names_stay_separate():
    for a, b in [
        ("TRANSAMINASI (AST)", "TRANSAMINASI (ALT)"),
        ("COLESTEROLO HDL", "COLESTEROLO LDL"),
        ("COLESTEROLO", "COLESTEROLO HDL"),
        ("Alfa 1 globuline", "Alfa 2 globuline"),
        ("Emoglobina", "HGB conc. media (MCHC)"),
    ]:
        first, second = _resolve((a, "blood"), (b, "blood"))
        assert first != second, (a, b)


def test_prefix_case_and_marks_are_ignored():
    ids = _resolve(("GLUCOSIO", "blood"), ("S-Glucosio", "blood"), ("s - glucosio**", "blood"))
    assert len(set(ids)) == 1


def test_urine_is_separate_from_blood():
    blood, urine = _resolve(("Glucosio", "blood"), ("Glucosio", "urine"))
    assert blood != urine


def test_urine_prefix_without_sample_type():
    blood, prefixed, urine, both = _resolve(
        ("Glucosio", "blood"), ("U-Glucosio", None), ("Glucosio", "urine"), ("U-Glucosio", "urine")
    )
    assert blood != prefixed
    assert prefixed == urine == both


def test_glucose_curve_points_share_one_test():
    """The OGTT chart plots the rows of one test, so every point must land there."""
    ids = _resolve(
        ("P-Glucosio curva oraria Basale", "blood"),
        ("P-Glucosio curva oraria dopo 30'", "blood"),
        ("P-Glucosio curva oraria dopo 120'", "blood"),
        ("Glucose T+60", "blood"),
        ("Glicemia 90 min", "blood"),
    )
    assert len(set(ids)) == 1


def test_plain_glucose_is_not_a_curve_point():
    curve, fasting, hba1c, urine = _resolve(
        ("P-Glucosio curva oraria dopo 30'", "blood"),
        ("Glicemia a digiuno", "blood"),
        ("Emoglobina glicata (HbA1c)", "blood"),
        ("Glucosio 60'", "urine"),
    )
    assert len({curve, fasting, hba1c, urine}) == 4


async def _lab_db(db):
    await db.executescript(
        """CREATE TABLE norm_lab_tests (id INTEGER PRIMARY KEY, canonical_code TEXT UNIQUE,
             canonical_display TEXT, unit_preferred TEXT);
           CREATE TABLE norm_lab_test_aliases (id INTEGER PRIMARY KEY,
             norm_lab_test_id INTEGER, alias TEXT, auto_mapped BOOLEAN);
           CREATE TABLE lab_results (norm_lab_test_id INTEGER, sample_type TEXT, unit TEXT);
           INSERT INTO norm_lab_tests VALUES (1, 'neutrophils', 'Neutrophils', '10^3/uL'),
             (2, 'hematocrit', 'Hematocrit', '%'), (3, 'hemoglobin', 'Hemoglobin', 'g/dL'),
             (4, 'hb-urine', 'Hb (urine)', NULL), (5, 'hgb', 'Hgb', NULL);
           INSERT INTO norm_lab_test_aliases (norm_lab_test_id, alias, auto_mapped)
             VALUES (1, 'Neutrofili', 0), (2, 'Ematocrito', 0);"""
    )


def test_percentage_is_separate_from_absolute_count():
    async def run():
        async with aiosqlite.connect(":memory:") as db:
            await _lab_db(db)
            labs = [
                {"test_name_original": n, "unit": u}
                for n, u in [
                    ("Neutrofili", "10^9/L"),
                    ("Neutrofili", "%"),
                    ("Neutrofili", "PerCento"),
                    ("Ematocrito", "%"),
                ]
            ]
            await resolve_extraction(db, {"lab_results": labs})
            return [lab["norm_lab_test_id"] for lab in labs]

    absolute, percent, spelled, hematocrit = asyncio.run(run())
    assert absolute == 1 and hematocrit == 2
    assert percent == spelled != absolute


def test_auto_merge_keeps_urine_and_percent_apart():
    async def run():
        async with aiosqlite.connect(":memory:") as db:
            await _lab_db(db)
            await db.execute("INSERT INTO lab_results VALUES (5, 'blood', 'g/dL')")
            entries = [
                {"id": i, "canonical_code": c, "canonical_display": d}
                for i, c, d in await db.execute_fetchall(
                    "SELECT id, canonical_code, canonical_display FROM norm_lab_tests"
                )
            ]
            proposals = [
                {"target_id": 4, "source_ids": [3, 5], "confidence": "high"},
                {"target_id": 1, "source_ids": [2], "confidence": "high"},
            ]
            return await _split_incompatible_lab_merges(db, proposals, entries)

    assert asyncio.run(run()) == [{"target_id": 3, "source_ids": [5], "confidence": "high"}]


def test_no_fuzzy_match_for_other_entities():
    async def run():
        async with aiosqlite.connect(":memory:") as db:
            await db.executescript(
                """CREATE TABLE norm_diagnoses (id INTEGER PRIMARY KEY,
                     canonical_code TEXT UNIQUE, canonical_display TEXT, icd10_code TEXT);
                   CREATE TABLE norm_diagnosis_aliases (id INTEGER PRIMARY KEY,
                     norm_diagnosis_id INTEGER, alias TEXT, auto_mapped BOOLEAN);"""
            )
            cache = AliasCache()
            return [
                await resolve_diagnosis(db, cache, name)
                for name in ("Ipertiroidismo", "Ipotiroidismo", "ipertiroidismo")
            ]

    hyper, hypo, again = asyncio.run(run())
    assert hyper == again != hypo
