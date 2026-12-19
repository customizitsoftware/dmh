import React from "react";

type Ctx = { value: string; onValueChange: (v: string) => void; name: string };
const RadioContext = React.createContext<Ctx | null>(null);

export const RadioGroup = ({
  value,
  onValueChange,
  className,
  children,
}: {
  value: string;
  onValueChange: (v: string) => void;
  className?: string;
  children: React.ReactNode;
}) => {
  const name = React.useId();
  return (
    <RadioContext.Provider value={{ value, onValueChange, name }}>
      <div role="radiogroup" className={className}>
        {children}
      </div>
    </RadioContext.Provider>
  );
};

export const RadioGroupItem = ({ value }: { value: string }) => {
  const ctx = React.useContext(RadioContext);
  if (!ctx) return null;
  return (
    <input
      type="radio"
      className="ui-radio"
      name={ctx.name}
      value={value}
      checked={ctx.value === value}
      onChange={() => ctx.onValueChange(value)}
    />
  );
};
