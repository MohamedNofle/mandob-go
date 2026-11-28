export interface JwtAccessPayload {
  sub: string;
  companyId: string;
  sessionId: string;
  roleCode: string;
  deviceId?: string | null;
}

export interface JwtRefreshPayload {
  sub: string;
  sessionId: string;
  tokenFamilyId: string;
}

export interface AuthenticatedUser {
  id: string;
  companyId: string;
  username: string;
  name: string;
  roleCode: string;
  permissions: string[];
  sessionId: string;
  deviceId?: string | null;
}
