/**
 * Top Apps widget: the apps using the most of the stat picked in the widget's
 * preferences right now. Refreshes on the "Live Refresh Cadence" while visible
 */

import { getPreferenceValues, Icon, Image, Widget } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { openCommandActions } from "../components/Actions";
import { WidgetNotice } from "../components/UpdateNotice";
import { getActiveProcesses, groupProcesses, metricValue, sortApps, SortMetric } from "../data/queries";
import { AppGroup } from "../data/types";
import { usePolling } from "../hooks/usePolling";
import { cadenceToMs, MonitorStatus, readMonitorStatus } from "../hooks/useLiveStats";
import { formatMetric } from "../utils/formatting";

/** A widget list shows at most 12 items */
const MAX_APPS = 12;

/** What one refresh reads: no apps when the app is too old or not running */
interface TopAppsData {
  status: MonitorStatus;
  apps: AppGroup[];
}

async function loadTopApps(metric: SortMetric): Promise<TopAppsData> {
  const status = await readMonitorStatus();
  if (status.table === null) {
    return { status: status, apps: [] };
  }
  const processes = await getActiveProcesses();
  const apps = sortApps(groupProcesses(processes, status.table), metric);
  return { status: status, apps: apps };
}

/** The command each stat opens, with the icon its list rows use */
interface MetricInfo {
  command: string;
  commandTitle: string;
  icon: Icon;
}

function metricInfo(metric: SortMetric): MetricInfo {
  switch (metric) {
    case "memory":
      return { command: "memory", commandTitle: "Memory Stats", icon: Icon.MemoryChip };
    case "cpu":
      return { command: "cpu", commandTitle: "CPU Stats", icon: Icon.ComputerChip };
    case "gpu":
      return { command: "gpu", commandTitle: "GPU Stats", icon: Icon.Eye };
    case "disk":
      return { command: "disk", commandTitle: "Disk Stats", icon: Icon.HardDrive };
    case "energy":
      return { command: "energy", commandTitle: "Power & Thermals Stats", icon: Icon.Bolt };
  }
}

/** The app's own icon when it lives in a .app bundle, otherwise the stat's icon */
function appIcon(app: AppGroup, fallback: Icon): Image.ImageLike {
  if (app.executablePath !== null) {
    const end = app.executablePath.indexOf(".app/");
    if (end !== -1) {
      return { fileIcon: app.executablePath.substring(0, end + ".app".length) };
    }
  }
  return fallback;
}

export default function TopApps() {
  const prefs = getPreferenceValues<Preferences.Widgets.TopApps>();
  const metric = prefs.sortMetric;
  const info = metricInfo(metric);

  // The card shows a failed refresh itself (see WidgetNotice), so no failure toast
  const { data, error, revalidate } = usePromise(loadTopApps, [metric], { onError: () => {} });
  usePolling(revalidate, cadenceToMs(prefs.refreshCadence));

  // Loading only until the first result (data or an error) arrives
  if (data === undefined && error === undefined) {
    return <Widget.List isLoading={true} />;
  }
  if (error !== undefined || data === undefined || data.status.table === null) {
    let outdatedVersion: string | null = null;
    if (data !== undefined) {
      outdatedVersion = data.status.outdatedVersion;
    }
    return <WidgetNotice outdatedVersion={outdatedVersion} error={error} />;
  }

  // The busiest apps first, skipping apps that use none of this stat right now
  const topApps: AppGroup[] = [];
  for (const app of data.apps) {
    if (topApps.length === MAX_APPS || metricValue(app, metric) <= 0) {
      break;
    }
    topApps.push(app);
  }

  const actions = openCommandActions(info.command, info.commandTitle);

  return (
    <Widget.List layout={Widget.List.Layout.Rows} isLoading={false} actions={actions}>
      {topApps.length === 0 && <Widget.EmptyState title="No app activity" subtitle="No app is using this right now." />}
      {topApps.map((app) => (
        <Widget.List.Item
          key={app.appName}
          id={app.appName}
          title={app.appName}
          icon={appIcon(app, info.icon)}
          accessories={[{ text: formatMetric(app, metric) }]}
          actions={actions}
        />
      ))}
    </Widget.List>
  );
}
