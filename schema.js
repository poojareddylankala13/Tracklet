export const stages = ["Applied", "Interview", "Offer", "Rejected"];
export const limits = { company: 80, role: 100, location: 80, notes: 1500 };

export function validDate(value) {
  return (
    typeof value === "string" &&
    /^[1-9]\d{3}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value)
  );
}

export function validate(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw Error("Expected an application object.");
  const data = {};
  for (const [key, max] of Object.entries(limits)) {
    const value = input[key] ?? "";
    if (typeof value !== "string" || value.trim().length > max)
      throw Error("Invalid " + key + " (maximum " + max + " characters).");
    data[key] = value.trim();
  }
  if (!data.company || !data.role)
    throw Error("Company and role are required.");
  const { stage, applied, followUp = "" } = input;
  if (!stages.includes(stage)) throw Error("Choose a valid stage.");
  if (!validDate(applied)) throw Error("Enter a valid application date.");
  if (followUp !== "" && (!validDate(followUp) || followUp < applied))
    throw Error("Follow-up must be on or after the application date.");
  return { ...data, stage, applied, followUp };
}
