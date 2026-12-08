// Every shared component needs a test file of its own next to it, so its
// edge cases are checked directly and not only through whichever screens use
// it today.
//
// Paths are relative to src/components. Only the keys are read; nothing is
// imported.
const components = Object.keys(
  import.meta.glob(["./**/*.tsx", "!./**/*.test.tsx"]),
).map((path) => path.slice(2));
const testFiles = new Set(
  Object.keys(import.meta.glob("./**/*.test.tsx")).map((path) =>
    path.slice(2),
  ),
);
const testFileOf = (component: string) =>
  component.replace(/\.tsx$/, ".test.tsx");

// Written before this rule existed. Shrink this list: add the test file, then
// remove the entry. Never add to it.
const NOT_YET_TESTED = [
  "CalcCard.tsx",
  "CharacterDetailModal.tsx",
  "CharacterNameLabel.tsx",
  "ChartsCard.tsx",
  "ClassIconImg.tsx",
  "ConversionSuggestionPanel.tsx",
  "CraftMaterialColumns.tsx",
  "CustomSlider.tsx",
  "EquipmentCalculatorPanel.tsx",
  "EquipmentTable.tsx",
  "FlagAlert.tsx",
  "FormRadioGroup.tsx",
  "JadeEnhanceListForm.tsx",
  "LastWeekSummary.tsx",
  "MaterialListTable.tsx",
  "MatsReferenceTables.tsx",
  "OrderSettingList.tsx",
  "RangeCalculatorPanel.tsx",
  "RangeFromTo.tsx",
  "SkillJadeCalcComp.tsx",
  "StatReferenceTables.tsx",
  "TaskFormModal.tsx",
  "TodoSaveButton.tsx",
  "WeeklyCharacterTable.tsx",
  "WeeklyRewardSummary.tsx",
  "widgets/CharacterIdWidget.tsx",
  "widgets/CharacterWidget.tsx",
  "widgets/TaskWidget.tsx",
  "widgets/index.tsx",
];

test("finds the components", () => {
  expect(components).toContain("DataTransfer.tsx");
  expect(components).not.toContain("DataTransfer.test.tsx");
});

test("every component has its own test file", () => {
  const missing = components.filter(
    (component) =>
      !testFiles.has(testFileOf(component)) &&
      !NOT_YET_TESTED.includes(component),
  );
  expect(missing, "add a <Component>.test.tsx next to these").toEqual([]);
});

test("the not-yet-tested list only names untested components that exist", () => {
  const stale = NOT_YET_TESTED.filter(
    (component) =>
      !components.includes(component) || testFiles.has(testFileOf(component)),
  );
  expect(stale, "remove these from NOT_YET_TESTED").toEqual([]);
});
