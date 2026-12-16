import { TAB_KEY } from "../../../constants/Common.constants";
import { HelpItem } from "./helpItem.type";

export const utilityHelpItems: HelpItem[] = [
  {
    key: TAB_KEY.setting,
    label: TAB_KEY.setting,
    children: (
      <div>
        <p>
          Display Settings: dark mode, reopening the last screen you used, and
          an optional custom background image (turn it on, paste an image URL,
          then Submit).
        </p>
        <p>
          Storage: how much of this browser&apos;s space is used. The limit is
          an estimate, as browsers don&apos;t report it. A warning shows from
          80%.
        </p>
        <p>
          Backup &amp; Transfer: everything is saved in this browser only.
          Export a file or text to keep a backup, and Import it on another
          browser or device to move your characters, IDs, tasks, todos and
          settings there.
        </p>
        <p>
          What&apos;s New and Release History list the latest changes. Have
          Something in Mind? links to where you can send feedback.
        </p>
      </div>
    ),
  },
];
