import React, { useCallback, useEffect, useState } from "react";
import { getPreferences, savePreferences } from "./services/dataService";
import { AppPage, Equipment, Goal, Preferences } from "./types/fitness";
import { AppShell } from "./components/AppShell";
import { AccessibleDialog } from "./components/AccessibleDialog";
import { ErrorState, LoadingState } from "./components/PageState";
import { PreferencesForm } from "./components/PreferencesForm";
import { MyPlanPage } from "./pages/MyPlanPage";
import { ExerciseLibraryPage } from "./pages/ExerciseLibraryPage";
import { WorkoutLogPage } from "./pages/WorkoutLogPage";
import { ProgressPage } from "./pages/ProgressPage";

export default function App() {
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [hasPreferences, setHasPreferences] = useState<boolean>(false);

  const [currentPage, setCurrentPage] = useState<AppPage>("plan");
  const [prefillExerciseId, setPrefillExerciseId] = useState<string | null>(
    null
  );
  const [planNotice, setPlanNotice] = useState<string | null>(null);

  // Onboarding save state
  const [savingSetup, setSavingSetup] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  // Unsaved changes guard for My Plan edit mode
  const [planHasUnsavedChanges, setPlanHasUnsavedChanges] = useState(false);
  const [pendingNavPage, setPendingNavPage] = useState<AppPage | null>(null);

  const checkInitialPreferences = useCallback(async () => {
    setBooting(true);
    setBootError(null);
    try {
      const prefs: Preferences | null = await getPreferences();
      setHasPreferences(Boolean(prefs));
    } catch {
      setBootError("We could not start your planner right now. Please try again.");
    } finally {
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    void checkInitialPreferences();
  }, [checkInitialPreferences]);

  useEffect(() => {
    if (!planHasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [planHasUnsavedChanges]);

  const handleNavigate = (page: AppPage) => {
    if (page === currentPage) return;
    if (currentPage === "plan" && planHasUnsavedChanges) {
      setPendingNavPage(page);
      return;
    }
    setCurrentPage(page);
  };

  const handleLogExerciseFromPlan = (exerciseId: string) => {
    if (planHasUnsavedChanges) {
      setPrefillExerciseId(exerciseId);
      setPendingNavPage("log");
      return;
    }
    setPrefillExerciseId(exerciseId);
    setCurrentPage("log");
  };

  const handleSetupSubmit = async (values: {
    goal: Goal;
    days: number[];
    equipment: Equipment;
  }) => {
    setSavingSetup(true);
    setSetupError(null);
    try {
      await savePreferences(values);
      setHasPreferences(true);
      setPlanNotice("Your personal plan is ready.");
      setCurrentPage("plan");
    } catch {
      setSetupError("Could not create your plan right now. Please try again.");
    } finally {
      setSavingSetup(false);
    }
  };

  return (
    <AppShell
      currentPage={currentPage}
      onNavigate={handleNavigate}
      showNav={!booting && !bootError && hasPreferences}
    >
      {booting ? (
        <LoadingState />
      ) : bootError ? (
        <ErrorState
          message={bootError}
          onRetry={() => void checkInitialPreferences()}
        />
      ) : !hasPreferences ? (
        <div className="max-w-2xl mx-auto">
          <div className="bg-[var(--color-stone-surface)] border border-[var(--color-stone-border)] rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink-primary)] tracking-tight">
                Set up your plan
              </h1>
              <p className="mt-2 text-base text-[var(--color-ink-secondary)]">
                Pick a goal, choose 1 to 5 workout days, and select your
                available equipment to build a balanced weekly schedule.
              </p>
            </div>

            <PreferencesForm
              submitLabel="Create my plan"
              isSaving={savingSetup}
              serverError={setupError}
              onSubmit={(vals) => void handleSetupSubmit(vals)}
            />
          </div>
        </div>
      ) : (
        <>
          {currentPage === "plan" && (
            <MyPlanPage
              onLogExercise={handleLogExerciseFromPlan}
              onDirtyChange={setPlanHasUnsavedChanges}
              initialNotice={planNotice}
              onClearInitialNotice={() => setPlanNotice(null)}
            />
          )}
          {currentPage === "library" && <ExerciseLibraryPage />}
          {currentPage === "log" && (
            <WorkoutLogPage
              prefillExerciseId={prefillExerciseId}
              onPrefillConsumed={() => setPrefillExerciseId(null)}
            />
          )}
          {currentPage === "progress" && <ProgressPage />}
        </>
      )}

      {/* Unsaved Plan Edits Confirmation Dialog */}
      <AccessibleDialog
        isOpen={Boolean(pendingNavPage)}
        onClose={() => {
          setPendingNavPage(null);
          setPrefillExerciseId(null);
        }}
        title="Unsaved changes"
        variant="modal"
      >
        <div className="space-y-5">
          <p className="text-base text-[var(--color-ink-primary)]">
            You have unsaved changes in your plan. Leave without saving?
          </p>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setPendingNavPage(null);
                setPrefillExerciseId(null);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--color-stone-border)] bg-[var(--color-stone-surface)] hover:bg-[var(--color-stone-subtle)] text-base font-medium text-[var(--color-ink-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              Stay on My Plan
            </button>
            <button
              type="button"
              onClick={() => {
                const target = pendingNavPage;
                setPlanHasUnsavedChanges(false);
                setPendingNavPage(null);
                if (target) setCurrentPage(target);
              }}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--color-sage-600)] hover:bg-[var(--color-sage-700)] text-white text-base font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Leave without saving
            </button>
          </div>
        </div>
      </AccessibleDialog>
    </AppShell>
  );
}
