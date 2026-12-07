export const PERFORMANCE_EMULATOR: Readonly<{
  projectId: string;
  firestoreHost: string;
  authHost: string;
}>;

export function configureEmulatorOnlyEnvironment(): void;
