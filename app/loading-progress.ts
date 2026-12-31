// Honest design loading stages. These labels follow real work in the
// Studio: catalogue planning, render, exact placement or number
// marking, then preparing the finished result. There is deliberately
// no percentage, because the render service does not report one.
export type LoadingStage =
  | "planning"
  | "designing"
  | "placing"
  | "marking"
  | "finishing";

export const LOADING_HEADLINE =
  "Your beautiful design is coming. This usually takes 30 to 90 seconds. Please keep this page open and do not go back.";

export const LOADING_STAGES: Array<{
  id: LoadingStage;
  label: string;
}> = [
  { id: "planning", label: "Planning real products" },
  { id: "designing", label: "Designing your room" },
  { id: "placing", label: "Placing exact pieces" },
  { id: "marking", label: "Marking numbers" },
  { id: "finishing", label: "Finishing touches" },
];

const REASSURANCE = [
  "We are choosing real products that fit your budget.",
  "Your room shape, windows and doors stay in place.",
  "Good designs take a little time. Please stay on this page.",
  "We are matching the numbers to the right pieces.",
  "Almost there. Your design and shopping list are being prepared.",
];

export function visibleLoadingStages(exactPlacement: boolean) {
  return LOADING_STAGES.filter(
    (item) => item.id !== (exactPlacement ? "marking" : "placing")
  );
}

export function loadingStageIndex(
  stage: LoadingStage,
  exactPlacement = false
): number {
  return visibleLoadingStages(exactPlacement).findIndex(
    (item) => item.id === stage
  );
}

export function loadingReassurance(elapsedSeconds: number): string {
  const safeSeconds = Number.isFinite(elapsedSeconds)
    ? Math.max(0, Math.floor(elapsedSeconds))
    : 0;
  return REASSURANCE[Math.floor(safeSeconds / 6) % REASSURANCE.length];
}

export function formatElapsed(elapsedSeconds: number): string {
  const safeSeconds = Number.isFinite(elapsedSeconds)
    ? Math.max(0, Math.floor(elapsedSeconds))
    : 0;
  if (safeSeconds < 60) return `${safeSeconds} seconds`;
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes} minute${minutes === 1 ? "" : "s"} ${seconds} seconds`;
}
