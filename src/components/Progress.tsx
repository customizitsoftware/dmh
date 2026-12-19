import React from "react";

export const Progress = ({ value }: { value: number }) => {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="ui-progress" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <div className="ui-progress-bar" style={{ width: `${v}%` }} />
    </div>
  );
};
