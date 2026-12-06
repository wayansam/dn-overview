import { Button, Result } from "antd";
import { Component, ReactNode } from "react";

// Browsers word a failed dynamic import differently.
const CHUNK_LOAD_ERROR =
  /dynamically imported module|Importing a module script failed|Loading chunk/i;

interface Props {
  children: ReactNode;
}

interface State {
  error?: Error;
}

// Screens load their code on demand. After a deploy, the code for a screen
// the user hasn't opened yet may no longer exist on the server, and without
// this the whole app would go blank. A reload fetches the new version. Any
// other error inside a screen also stays inside it, so the sidebar keeps
// working. Give it a `key` per screen so switching screens clears the error.
class ScreenErrorBoundary extends Component<Props, State> {
  state: State = {};

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }
    const isOutdated = CHUNK_LOAD_ERROR.test(error.message);
    return (
      <Result
        status={isOutdated ? "info" : "warning"}
        title={
          isOutdated
            ? "A new version of DN Overview is available"
            : "This screen ran into a problem"
        }
        subTitle={
          isOutdated
            ? "Reload to open this screen. Your saved data stays as it is."
            : "Reloading usually fixes it. Your saved data stays as it is."
        }
        extra={
          <Button type="primary" onClick={() => window.location.reload()}>
            Reload
          </Button>
        }
      />
    );
  }
}

export default ScreenErrorBoundary;
