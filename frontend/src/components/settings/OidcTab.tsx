import { useEffect, useState } from "react";
import {
  SettingsForm,
  TextField,
  ToggleField,
  useSettingsSave,
} from "./SettingsFormHelpers";
import { useSettings } from "@/hooks/data";

import { useTranslation } from "react-i18next";
const parseRoleList = (v: string): string[] =>
  v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const arraysEqual = (a: string[], b: string[]): boolean => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};

export default function OidcTab() {
  const { t } = useTranslation();

  const [s, setS] = useState<any>(null);
  const [f, setF] = useState<any>({});
  const { saving, saved, save } = useSettingsSave();
  const { data: settingsData } = useSettings();

  useEffect(() => {
    if (!settingsData) return;
    setS(settingsData);
    setF({
      oidc_enabled: settingsData.oidc.enabled,
      oidc_provider_url: settingsData.oidc.provider_url || "",
      oidc_client_id: settingsData.oidc.client_id || "",
      oidc_client_secret: "",
      oidc_scopes: settingsData.oidc.scopes || "openid profile email",
      oidc_auto_create_user: settingsData.oidc.auto_create_user,
      oidc_username_claim:
        settingsData.oidc.username_claim || "preferred_username",
      oidc_display_name_claim: settingsData.oidc.display_name_claim || "name",
      oidc_sync_roles: !!settingsData.oidc.sync_roles,
      oidc_roles_claim: settingsData.oidc.roles_claim || "groups",
      oidc_admin_roles: (settingsData.oidc.admin_roles || []).join(", "),
      oidc_editor_roles: (settingsData.oidc.editor_roles || []).join(", "),
      oidc_viewer_roles: (settingsData.oidc.viewer_roles || []).join(", "),
      oidc_default_role: settingsData.oidc.default_role || "viewer",
      oidc_hide_password_login: !!settingsData.oidc.hide_password_login,
    });
  }, [settingsData]);

  if (!s)
    return <div className="text-muted-foreground">{t("common.loading")}</div>;

  const admin = parseRoleList(f.oidc_admin_roles || "");
  const editor = parseRoleList(f.oidc_editor_roles || "");
  const viewer = parseRoleList(f.oidc_viewer_roles || "");

  return (
    <SettingsForm
      title={t("oidcTab.oidcSsoAuthentikKeycloakEtc")}
      saving={saving}
      saved={saved}
      onSave={() =>
        save({
          oidc_enabled:
            f.oidc_enabled !== s.oidc.enabled ? f.oidc_enabled : undefined,
          oidc_provider_url:
            f.oidc_provider_url !== (s.oidc.provider_url || "")
              ? f.oidc_provider_url
              : undefined,
          oidc_client_id:
            f.oidc_client_id !== (s.oidc.client_id || "")
              ? f.oidc_client_id
              : undefined,
          oidc_client_secret: f.oidc_client_secret || undefined,
          oidc_scopes:
            f.oidc_scopes !== (s.oidc.scopes || "") ? f.oidc_scopes : undefined,
          oidc_auto_create_user:
            f.oidc_auto_create_user !== s.oidc.auto_create_user
              ? f.oidc_auto_create_user
              : undefined,
          oidc_username_claim:
            f.oidc_username_claim !== (s.oidc.username_claim || "")
              ? f.oidc_username_claim
              : undefined,
          oidc_display_name_claim:
            f.oidc_display_name_claim !== (s.oidc.display_name_claim || "")
              ? f.oidc_display_name_claim
              : undefined,
          oidc_sync_roles:
            f.oidc_sync_roles !== !!s.oidc.sync_roles
              ? f.oidc_sync_roles
              : undefined,
          oidc_roles_claim:
            f.oidc_roles_claim !== (s.oidc.roles_claim || "")
              ? f.oidc_roles_claim
              : undefined,
          oidc_admin_roles: arraysEqual(admin, s.oidc.admin_roles || [])
            ? undefined
            : admin,
          oidc_editor_roles: arraysEqual(editor, s.oidc.editor_roles || [])
            ? undefined
            : editor,
          oidc_viewer_roles: arraysEqual(viewer, s.oidc.viewer_roles || [])
            ? undefined
            : viewer,
          oidc_default_role:
            f.oidc_default_role !== (s.oidc.default_role || "")
              ? f.oidc_default_role
              : undefined,
          oidc_hide_password_login:
            f.oidc_hide_password_login !== !!s.oidc.hide_password_login
              ? f.oidc_hide_password_login
              : undefined,
        })
      }
    >
      <ToggleField
        label={t("oidcTab.enableOidc")}
        value={f.oidc_enabled}
        onChange={(v) => setF({ ...f, oidc_enabled: v })}
        description={t("oidcTab.showSignInWithSso")}
      />
      <ToggleField
        label={t("oidcTab.hidePasswordLogin")}
        value={f.oidc_hide_password_login}
        onChange={(v) => setF({ ...f, oidc_hide_password_login: v })}
        description={t("oidcTab.whenSsoIsEnabledHide")}
      />
      <TextField
        label={t("oidcTab.providerUrl")}
        value={f.oidc_provider_url}
        onChange={(v) => setF({ ...f, oidc_provider_url: v })}
        placeholder="https://auth.example.com/application/o/asclepius/"
      />
      <TextField
        label={t("oidcTab.clientId")}
        value={f.oidc_client_id}
        onChange={(v) => setF({ ...f, oidc_client_id: v })}
      />
      <TextField
        label={t("oidcTab.clientSecret")}
        value={f.oidc_client_secret}
        onChange={(v) => setF({ ...f, oidc_client_secret: v })}
        type="password"
        placeholder={
          s.oidc.has_client_secret ? "configured" : t("oidcTab.notSet")
        }
      />
      <TextField
        label={t("oidcTab.scopes")}
        value={f.oidc_scopes}
        onChange={(v) => setF({ ...f, oidc_scopes: v })}
        description={t("oidcTab.addGroupsWhenSyncingRoles")}
      />
      <ToggleField
        label={t("oidcTab.autoCreateUsers")}
        value={f.oidc_auto_create_user}
        onChange={(v) => setF({ ...f, oidc_auto_create_user: v })}
        description={t("oidcTab.createALocalUserOn")}
      />
      <TextField
        label={t("oidcTab.usernameClaim")}
        value={f.oidc_username_claim}
        onChange={(v) => setF({ ...f, oidc_username_claim: v })}
        placeholder="preferred_username"
      />
      <TextField
        label={t("oidcTab.displayNameClaim")}
        value={f.oidc_display_name_claim}
        onChange={(v) => setF({ ...f, oidc_display_name_claim: v })}
        placeholder="name"
      />

      <div className="pt-2 border-t">
        <h4 className="text-sm font-semibold mb-2">{t("oidcTab.roleSync")}</h4>
        <p className="text-xs text-muted-foreground mb-3">
          {t("oidcTab.whenEnabledAUserS")}
        </p>
      </div>
      <ToggleField
        label={t("oidcTab.syncRolesOnLogin")}
        value={f.oidc_sync_roles}
        onChange={(v) => setF({ ...f, oidc_sync_roles: v })}
        description={t("oidcTab.overwriteTheLocalRoleFrom")}
      />
      <TextField
        label={t("oidcTab.rolesClaim")}
        value={f.oidc_roles_claim}
        onChange={(v) => setF({ ...f, oidc_roles_claim: v })}
        placeholder="groups"
        description={t("oidcTab.dottedPathAuthentikGroupsKeycloak")}
      />
      <TextField
        label={t("oidcTab.adminGroups")}
        value={f.oidc_admin_roles}
        onChange={(v) => setF({ ...f, oidc_admin_roles: v })}
        placeholder="asclepius-admins"
        description={t("oidcTab.commaSeparatedListOfOidc")}
      />
      <TextField
        label={t("oidcTab.editorGroups")}
        value={f.oidc_editor_roles}
        onChange={(v) => setF({ ...f, oidc_editor_roles: v })}
        placeholder="asclepius-editors"
        description={t("oidcTab.commaSeparatedListOfOidc2")}
      />
      <TextField
        label={t("oidcTab.viewerGroups")}
        value={f.oidc_viewer_roles}
        onChange={(v) => setF({ ...f, oidc_viewer_roles: v })}
        placeholder="asclepius-viewers"
        description={t("oidcTab.commaSeparatedListOfOidc3")}
      />
      <TextField
        label={t("oidcTab.defaultRole")}
        value={f.oidc_default_role}
        onChange={(v) => setF({ ...f, oidc_default_role: v })}
        placeholder="viewer"
        description={t("oidcTab.appliedWhenSyncIsOn")}
      />
    </SettingsForm>
  );
}
