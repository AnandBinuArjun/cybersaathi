export type ProcessingMode = "PRIVATE" | "BALANCED" | "CLOUD_ASSISTED";

export const DEFAULT_PROCESSING_MODE: ProcessingMode = "PRIVATE";

export interface ModeCapabilities {
  localAnalysis: boolean;
  localOcr: boolean;
  encryptedLocalVault: boolean;
  externalReputationLookup: boolean;
  cloudAiAssistance: boolean;
  cloudSync: boolean;
}

export const MODE_CAPABILITIES: Record<ProcessingMode, ModeCapabilities> = {
  PRIVATE: {
    localAnalysis: true,
    localOcr: true,
    encryptedLocalVault: true,
    externalReputationLookup: false,
    cloudAiAssistance: false,
    cloudSync: false,
  },
  BALANCED: {
    localAnalysis: true,
    localOcr: true,
    encryptedLocalVault: true,
    externalReputationLookup: true,
    cloudAiAssistance: false,
    cloudSync: true,
  },
  CLOUD_ASSISTED: {
    localAnalysis: true,
    localOcr: true,
    encryptedLocalVault: true,
    externalReputationLookup: true,
    cloudAiAssistance: true,
    cloudSync: true,
  },
};
