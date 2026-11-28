export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    username: string;
    roleCode: string;
  };
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export interface ActivateDeviceRequest {
  activationCode: string;
  deviceIdentifier: string;
  platform: 'ANDROID' | 'WINDOWS';
  model?: string;
  appVersion?: string;
}

export interface ActivateDeviceResponse {
  accessToken: string;
  refreshToken: string;
  device: {
    id: string;
    deviceIdentifier: string;
    platform: string;
    status: string;
  };
  user: {
    id: string;
    name: string;
    username: string;
    roleCode: string;
  };
}

export interface IssueActivationCodeRequest {
  userId: string;
  expiresInHours?: number;
}

export interface IssueActivationCodeResponse {
  userId: string;
  activationCode: string;
  expiresAt: string;
}
