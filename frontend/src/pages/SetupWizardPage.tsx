import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/api/client";
import { getErrorMessage } from "@/lib/errors";
import { User, Heart, ChevronRight, ChevronLeft, Check } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";

import { useTranslation } from "react-i18next";
type Step = "welcome" | "account" | "patient" | "done";

export default function SetupWizardPage() {
  const { t } = useTranslation();

  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [step, setStep] = useState<Step>("welcome");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Account fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [setupToken, setSetupToken] = useState("");

  // Patient fields (pre-filled from account display_name)
  const [patientName, setPatientName] = useState("");
  const [patientDob, setPatientDob] = useState("");
  const [patientSex, setPatientSex] = useState("");

  const goToPatient = () => {
    setError("");
    if (!setupToken.trim()) {
      setError(t("setupWizardPage.setupTokenIsRequired"));
      return;
    }
    if (!username.trim()) {
      setError(t("setupWizardPage.usernameIsRequired"));
      return;
    }
    if (!password) {
      setError(t("setupWizardPage.passwordIsRequired"));
      return;
    }
    if (password.length < 4) {
      setError(t("setupWizardPage.passwordMustBeAtLeast"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("setupWizardPage.passwordsDoNotMatch"));
      return;
    }
    // Pre-fill patient name from display name if empty
    if (!patientName) setPatientName(displayName || username);
    setStep("patient");
  };

  const handleComplete = async () => {
    setError("");
    setLoading(true);
    try {
      await api.post("/setup/complete", {
        username: username.trim(),
        password,
        display_name: displayName.trim() || username.trim(),
        patient_name:
          patientName.trim() || displayName.trim() || username.trim(),
        patient_date_of_birth: patientDob || null,
        patient_sex: patientSex || null,
        setup_token: setupToken.trim(),
      });
      setStep("done");
    } catch (err: any) {
      setError(getErrorMessage(err, t("setupWizardPage.setupFailed")));
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = async () => {
    await refreshUser();
    navigate("/");
  };

  const labelClass = "mb-1 block text-sm font-medium";

  return (
    // Safe-area insets live on the outer shell so the inner 1rem padding is
    // preserved on devices without insets (pt-safe would otherwise zero it).
    <div className="flex min-h-dvh flex-col bg-muted/30 pt-safe pb-safe pl-safe pr-safe">
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-lg border bg-card p-6 sm:p-8 shadow-raised">
          {/* Step indicator */}
          <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
            {["welcome", "account", "patient", "done"].map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={`h-2.5 w-2.5 rounded-full transition-colors ${
                    s === step
                      ? "bg-primary"
                      : ["welcome", "account", "patient", "done"].indexOf(
                            step,
                          ) > i
                        ? "bg-primary/50"
                        : "bg-muted-foreground/25"
                  }`}
                />
                {i < 3 && <div className="h-px w-6 bg-muted-foreground/25" />}
              </div>
            ))}
          </div>

          {/* Welcome */}
          {step === "welcome" && (
            <div className="text-center space-y-4">
              <img
                src="/logo.svg"
                alt={t("common.asclepius")}
                className="h-14 w-14 mx-auto rounded-lg"
              />
              <h1 className="text-2xl font-semibold">
                {t("setupWizardPage.welcomeToAsclepius")}
              </h1>
              <p className="text-muted-foreground text-sm">
                {t("setupWizardPage.yourSelfHostedMedicalRecords")}
              </p>
              <Button
                size="lg"
                className="mt-4 w-full sm:w-auto"
                onClick={() => setStep("account")}
              >
                {t("setupWizardPage.getStarted")}{" "}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Account creation */}
          {step === "account" && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <User className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">
                  {t("setupWizardPage.createYourAccount")}
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                {t("setupWizardPage.thisWillBeTheAdministrator")}
              </p>

              {error && (
                <div className="rounded-md bg-destructive-soft px-3 py-2 text-sm text-destructive">
                  {error}
                </div>
              )}

              <div>
                <label className={labelClass} htmlFor="setup-token">
                  {t("setupWizardPage.setupToken")}
                </label>
                <Input
                  id="setup-token"
                  type="password"
                  autoComplete="off"
                  value={setupToken}
                  onChange={(e) => setSetupToken(e.target.value)}
                  required
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("setupWizardPage.printedInTheAsclepiusCore")}
                </p>
              </div>

              <div>
                <label className={labelClass}>{t("common.displayName")}</label>
                <Input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t("setupWizardPage.eGJohnSmith")}
                  autoFocus
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("setupWizardPage.yourFullNameUsedTo")}
                </p>
              </div>

              <div>
                <label className={labelClass}>
                  {t("setupWizardPage.username")}
                </label>
                <Input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t("setupWizardPage.eGJsmith")}
                  required
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    {t("setupWizardPage.password")}
                  </label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {t("setupWizardPage.confirmPassword")}
                  </label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={() => setStep("welcome")}
                >
                  <ChevronLeft className="h-4 w-4" />{" "}
                  {t("setupWizardPage.back")}
                </Button>
                <Button
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={goToPatient}
                >
                  {t("common.next")} <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Patient creation */}
          {step === "patient" && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Heart className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">
                  {t("setupWizardPage.firstPatientProfile")}
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                {t("setupWizardPage.preFilledWithYourAccount")}
              </p>

              {error && (
                <div className="rounded-md bg-destructive-soft px-3 py-2 text-sm text-destructive">
                  {error}
                </div>
              )}

              <div>
                <label className={labelClass}>
                  {t("setupWizardPage.patientName")}
                </label>
                <Input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    {t("setupWizardPage.dateOfBirth")}
                  </label>
                  <Input
                    type="date"
                    value={patientDob}
                    onChange={(e) => setPatientDob(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {t("setupWizardPage.sex")}
                  </label>
                  <Select
                    value={patientSex}
                    onChange={(e) => setPatientSex(e.target.value)}
                  >
                    <option value="">—</option>
                    <option value="M">{t("setupWizardPage.male")}</option>
                    <option value="F">{t("setupWizardPage.female")}</option>
                    <option value="O">{t("setupWizardPage.other")}</option>
                  </Select>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={() => setStep("account")}
                >
                  <ChevronLeft className="h-4 w-4" />{" "}
                  {t("setupWizardPage.back")}
                </Button>
                <Button
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={handleComplete}
                  loading={loading}
                >
                  {loading
                    ? t("setupWizardPage.settingUp")
                    : t("setupWizardPage.completeSetup")}
                  {!loading && <Check className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          )}

          {/* Done */}
          {step === "done" && (
            <div className="text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-soft">
                <Check className="h-8 w-8 text-success" />
              </div>
              <h2 className="text-xl font-semibold">
                {t("setupWizardPage.youReAllSet")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {t("setupWizardPage.yourAccountAndPatientProfile")}
              </p>
              <Button
                size="lg"
                className="mt-2 w-full sm:w-auto"
                onClick={handleFinish}
              >
                {t("setupWizardPage.goToDashboard")}{" "}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
