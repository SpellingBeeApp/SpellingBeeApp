"use client";

import React from "react";
import { Check, Lock } from "lucide-react";
import {
  VOCAB_CURRICULUM_UNITS,
  VocabCurriculumUnit,
  VocabTrack,
  getVocabCurriculumProgressSummary,
  isVocabUnitComplete,
  isVocabUnitUnlocked,
} from "@/helpers/vocabCurriculum";
import { loadPracticeProgress } from "@/helpers/practiceProgress";

type UnitState = "complete" | "current" | "locked";

type Props = {
  track: VocabTrack;
  onSelectUnit: (unit: VocabCurriculumUnit) => void;
};

export default function VocabCurriculumPicker({ track, onSelectUnit }: Props) {
  // Progress only exists in localStorage — load after mount so the server
  // render and first client render match (same hydration-safe pattern used
  // elsewhere in VocabularyPractice/PracticeQuiz).
  const [unitStates, setUnitStates] = React.useState<Record<string, UnitState>>({});
  const [summary, setSummary] = React.useState<{ completedUnits: number; totalUnits: number }>({
    completedUnits: 0,
    totalUnits: VOCAB_CURRICULUM_UNITS[track].length,
  });
  const currentUnitRef = React.useRef<HTMLButtonElement | null>(null);

  React.useEffect(() => {
    const progress = loadPracticeProgress();
    const units = VOCAB_CURRICULUM_UNITS[track];
    const states: Record<string, UnitState> = {};

    units.forEach((unit, index) => {
      if (isVocabUnitComplete(progress, unit)) {
        states[unit.id] = "complete";
      } else if (isVocabUnitUnlocked(progress, track, index)) {
        states[unit.id] = "current";
      } else {
        states[unit.id] = "locked";
      }
    });

    setUnitStates(states);
    setSummary(getVocabCurriculumProgressSummary(progress, track));

    const frame = requestAnimationFrame(() => {
      currentUnitRef.current?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [track]);

  const units = VOCAB_CURRICULUM_UNITS[track];

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <div className="flex justify-between text-sm font-medium">
          <span>Curriculum progress</span>
          <span className="text-base-content/60">
            Unit {Math.min(summary.completedUnits + 1, summary.totalUnits)} of{" "}
            {summary.totalUnits}
          </span>
        </div>
        <progress
          className="progress progress-primary w-full"
          value={summary.completedUnits}
          max={summary.totalUnits}
        />
      </div>

      <div className="max-h-56 overflow-y-auto pr-1 -mr-1">
        <div className="flex flex-wrap gap-1.5">
          {units.map((unit) => {
            const state = unitStates[unit.id] ?? "locked";
            return (
              <button
                key={unit.id}
                type="button"
                ref={state === "current" ? currentUnitRef : undefined}
                disabled={state === "locked"}
                onClick={() => onSelectUnit(unit)}
                aria-label={`Unit ${unit.unitNumber}, ${state}`}
                className={`btn btn-xs sm:btn-sm rounded-full w-10 ${
                  state === "complete"
                    ? "btn-success text-success-content"
                    : state === "current"
                      ? "btn-primary ring-2 ring-primary ring-offset-2 ring-offset-base-100"
                      : "btn-disabled bg-base-200 text-base-content/30"
                }`}
              >
                {state === "complete" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : state === "locked" ? (
                  <Lock className="h-3 w-3" />
                ) : (
                  unit.unitNumber
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
