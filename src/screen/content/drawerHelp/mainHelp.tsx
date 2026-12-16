import { PatchNoteLink } from "../../../components/PatchNoteLink";
import { TAB_KEY } from "../../../constants/Common.constants";
import { HelpItem } from "./helpItem.type";

export const mainHelpItems: HelpItem[] = [
  {
    key: TAB_KEY.mainGeneral,
    label: TAB_KEY.mainGeneral,
    children: (
      <div>
        <p>
          Your dashboard: server time and the weekly reset countdown, plus
          widgets for your Characters, IDs, Tasks and the latest Release
          Notes.
        </p>
        <p>
          Use Customize to choose which widgets show and in what order. The
          widgets fill in as you add characters, IDs and tasks in their
          screens.
        </p>
        <p>
          Storage shows how full this browser&apos;s saved data is. Click it
          for the details in Setting.
        </p>
      </div>
    ),
  },
  {
    key: TAB_KEY.mainId,
    label: TAB_KEY.mainId,
    children: (
      <div>
        <p>
          An ID groups several characters, like an in-game account. Up to 5
          IDs, names must be unique.
        </p>
        <p>
          Expand a row to see its characters. Deleting an ID keeps its
          characters, they just lose the ID.
        </p>
        <p>Data is saved in this browser only.</p>
      </div>
    ),
  },
  {
    key: TAB_KEY.mainCharacter,
    label: TAB_KEY.mainCharacter,
    children: (
      <div>
        <p>
          The table lists every character, with filters and adjustable
          columns. Details opens a character, use Edit there to change it.
          Add creates a new one (up to 25).
        </p>
        <p>
          Names are letters and numbers only, up to 15 characters, and must be
          unique. Only one character can be main.
        </p>
        <p>
          Paradox Warrior is created directly at Lv.100, so it has no 2nd
          Job.
        </p>
        <p>Data is saved in this browser only.</p>
        <PatchNoteLink
          href="https://patchnote.dragonnest.com/sea/202/c/1"
          label="New Class - Paradox Warrior"
        />
      </div>
    ),
  },
  {
    key: TAB_KEY.mainTask,
    label: TAB_KEY.mainTask,
    children: (
      <div>
        <p>
          Use Add to track a task, optionally for an ID and a character. Picking
          an ID narrows the character list.
        </p>
        <p>
          Done records today as Last Cleared, Reset clears it back to "-".
        </p>
        <p>
          Both weekly tables reset every Saturday at 09:00 server time
          (UTC+8): anything done before then is cleared, floors and settings
          are kept.
        </p>
        <p>
          Weekly Character lists every character: tick an activity to record
          today, untick to remove it. Customize excludes characters from an
          activity, Details shows the dates for one character.
        </p>
        <p>Data is saved in this browser only.</p>
      </div>
    ),
  },
  {
    key: TAB_KEY.mainTodo,
    label: TAB_KEY.mainTodo,
    children: (
      <div>
        <p>
          Fill in a calculator, then use Save to Todo at its Material List
          heading. Give it a title, and optionally a character and a note.
          It also keeps what the calculator was set to (items, levels,
          options), and the warnings it shows (e.g. an attempt might fail),
          since the materials assume every attempt succeeds.
        </p>
        <p>
          Click the calculator name on a todo to open that calculator again
          with the same inputs. Saving it from there offers to update the todo
          instead of adding a new one. Tick a todo when it's done; Edit and
          Delete are under the ⋯ menu.
        </p>
        <p>
          Items needed adds up the materials of the todos shown: narrow it
          with the search (title, note, calculator, character or material),
          the character filter, or Active / Done. Done todos are not counted.
        </p>
        <p>
          Materials are kept as they were when saved; Load and save again to
          refresh them after an update to the calculator.
        </p>
        <p>
          The Export / Import menu moves only the todo list. Add keeps your list, Replace
          removes it first. The backup in Setting includes todos too. Data is
          saved in this browser only.
        </p>
      </div>
    ),
  },
  {
    key: TAB_KEY.mainCompare,
    label: TAB_KEY.mainCompare,
    children: (
      <div>
        <p>
          Pick an equipment line, slot and enhancement level for Equipment A
          and Equipment B.
        </p>
        <p>
          The table lists every stat either equipment has, and the Difference
          column shows B minus A. Flat stats also show the change in percent
          relative to A.
        </p>
        <p>
          Use Swap to flip A and B. Only base stats per enhancement level are
          compared, random add-on stats are not included.
        </p>
      </div>
    ),
  },
];
