/*
From Uiverse.io by PriyanshuGupta28 - https://uiverse.io/PriyanshuGupta28/orange-newt-23
MIT License, Copyright (c) PriyanshuGupta28 (Priyanshu Gupta)
*/
import { useState } from 'react';

const DEFAULT_STEPS = [
  {
    title: 'Google Verification',
    subtitle: 'Verified account entry without password leaks',
  },
  {
    title: 'Identity & Personality Check',
    subtitle: 'Live selfie match + 28 situational questions',
  },
  {
    title: 'Blind Chat & Mutual Reveal',
    subtitle: 'Silhouettes stay locked until both consent',
  },
];

export default function StepperCard({ steps = DEFAULT_STEPS }) {
  const [activeIndex, setActiveIndex] = useState(1);

  return (
    <div className="ub-stepper-box">
      {steps.map((step, idx) => {
        const isCompleted = idx < activeIndex;
        const isActive = idx === activeIndex;
        const stateClass = isCompleted
          ? 'ub-stepper-completed'
          : isActive
          ? 'ub-stepper-active'
          : 'ub-stepper-pending';

        const statusLabel = isCompleted ? 'Completed' : isActive ? 'In Progress' : 'Pending';

        return (
          <div key={step.title} className={`ub-stepper-step ${stateClass}`}>
            <div className="ub-stepper-circle">
              {isCompleted ? (
                <svg
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  height="16"
                  width="16"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
                </svg>
              ) : (
                idx + 1
              )}
            </div>
            {idx < steps.length - 1 && <div className="ub-stepper-line" />}
            <div className="ub-stepper-content">
              <div className="ub-stepper-title">{step.title}</div>
              <div className="ub-stepper-status">{statusLabel}</div>
              <div className="ub-stepper-time">{step.subtitle}</div>
            </div>
          </div>
        );
      })}

      <div className="ub-stepper-controls">
        <button
          type="button"
          disabled={activeIndex === 0}
          onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
          className="ub-stepper-button"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8"
            />
          </svg>
          Previous
        </button>
        <button
          type="button"
          disabled={activeIndex === steps.length - 1}
          onClick={() => setActiveIndex((i) => Math.min(steps.length - 1, i + 1))}
          className="ub-stepper-button ub-stepper-button-primary"
        >
          Next
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
