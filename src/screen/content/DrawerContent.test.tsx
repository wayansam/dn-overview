import { TAB_GROUP_LIST } from "../../constants/Common.constants";
import { listHelp } from "./DrawerContent";

// Every sidebar tab should explain itself in the help drawer, rather than
// only showing the generic intro.
test.each(TAB_GROUP_LIST.flatMap((group) => group.children))(
  "$name has its own help",
  ({ key }) => {
    expect(listHelp.some((item) => item.key === key)).toBe(true);
  }
);
