import { QuestionCircleOutlined } from "@ant-design/icons";
import { Button, Drawer } from "antd";
import { useState } from "react";
import DrawerContent from "./content/DrawerContent";

// Help for the current screen. It sits in the header beside the screen title
// instead of floating over the page, where it covered table content on phones.
const HelpButton = ({ compact }: { compact?: boolean }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        icon={<QuestionCircleOutlined />}
        aria-label="Help"
        onClick={() => setOpen(true)}
      >
        {!compact && "Help"}
      </Button>
      <Drawer
        title="Help"
        placement="right"
        onClose={() => setOpen(false)}
        open={open}
      >
        <DrawerContent />
      </Drawer>
    </>
  );
};

export default HelpButton;
