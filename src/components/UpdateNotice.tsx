/**
 * UpdateNotice: full-screen message shown when the installed Mac Performance Monitor is
 * older than the first release the extension works with. Pressing Enter opens the releases page.
 *
 * WidgetNotice: the card a widget shows instead of its data: when the installed app is
 * too old, when the app isn't running, or when the database could not be read.
 * Clicking the card opens the releases page or the app.
 */

import { Action, ActionPanel, Detail, Icon, Widget } from "@raycast/api";
import { MINIMUM_APP_VERSION, RELEASES_URL } from "../data/appVersion";
import { openApp } from "../utils/deepLink";
import { OpenMonitorAction } from "./Actions";

interface UpdateNoticeProps {
  installedVersion: string;
}

export function UpdateNotice(props: UpdateNoticeProps) {
  const markdown =
    "## Update Mac Performance Monitor\n\n" +
    "Version " +
    props.installedVersion +
    " is installed. This extension needs version " +
    MINIMUM_APP_VERSION +
    " or later.";

  return (
    <Detail
      markdown={markdown}
      actions={
        <ActionPanel>
          <Action.OpenInBrowser title="Open Releases Page" url={RELEASES_URL} />
          <OpenMonitorAction />
        </ActionPanel>
      }
    />
  );
}

interface WidgetNoticeProps {
  /** The installed app version when it is too old, otherwise null. */
  outdatedVersion: string | null;
  /** The error from the latest refresh, if it failed. */
  error: Error | undefined;
}

export function WidgetNotice(props: WidgetNoticeProps) {
  const openAppAction = (
    <ActionPanel>
      <Action title="Open Mac Performance Monitor" icon={Icon.AppWindow} onAction={openApp} />
    </ActionPanel>
  );

  if (props.error !== undefined) {
    return (
      <Widget.Status
        isLoading={false}
        title="Could not read performance data"
        subtitle={props.error.message}
        actions={openAppAction}
      />
    );
  }

  if (props.outdatedVersion !== null) {
    return (
      <Widget.Status
        isLoading={false}
        title="Update Mac Performance Monitor"
        subtitle={"Version " + props.outdatedVersion + " is installed. Needs " + MINIMUM_APP_VERSION + " or later."}
        actions={
          <ActionPanel>
            <Action.OpenInBrowser title="Open Releases Page" url={RELEASES_URL} />
          </ActionPanel>
        }
      />
    );
  }

  return (
    <Widget.Status
      isLoading={false}
      title="Mac Performance Monitor isn't running"
      subtitle="Click to open it."
      actions={openAppAction}
    />
  );
}
