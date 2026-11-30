"use client";

import { useRef, useState, type ReactNode } from "react";
import { LogoMarquee } from "../catalog/code/blocks/logo-marquee";
import { TestimonialWall } from "../catalog/code/blocks/testimonial-wall";
import { AgentCheckpoints } from "../catalog/code/components/agent-checkpoints";
import { AgentCrew } from "../catalog/code/components/agent-crew";
import AgentCursorsDemo from "../catalog/code/components/agent-cursors/demo";
import AgentFindingsDemo from "../catalog/code/components/agent-findings/demo";
import AgentFleetDemo from "../catalog/code/components/agent-fleet/demo";
import { AgentGraphDemo } from "../catalog/code/components/agent-graph/demo";
import AgentHandoffDemo from "../catalog/code/components/agent-handoff";
import AgentLanesDemo from "../catalog/code/components/agent-lanes/demo";
import AgentFinderDemo from "../catalog/code/components/agent-finder/demo";
import AgentFlameGraphDemo from "../catalog/code/components/agent-flame-graph/demo";
import AgentInboxDemo from "../catalog/code/components/agent-inbox/demo";
import AgentIssueStackDemo from "../catalog/code/components/agent-issue-stack/demo";
import AgentLedgerDemo from "../catalog/code/components/agent-ledger/demo";
import AgentLoopDemo from "../catalog/code/components/agent-loop";
import AgentMetroMapDemo from "../catalog/code/components/agent-metro-map";
import AgentOrgChartDemo from "../catalog/code/components/agent-org-chart/demo";
import AgentOverlapMapDemo from "../catalog/code/components/agent-overlap-map/demo";
import AgentPlanDemo from "../catalog/code/components/agent-plan/demo";
import AgentRecapDemo from "../catalog/code/components/agent-recap/demo";
import AgentRouterDemo from "../catalog/code/components/agent-router";
import AgentStateMachineDemo from "../catalog/code/components/agent-state-machine";
import AgentSteeringDemo from "../catalog/code/components/agent-steering/demo";
import AgentTimeSplitDemo from "../catalog/code/components/agent-time-split/demo";
import AgentTimingDemo from "../catalog/code/components/agent-timing";
import AgentTrailDemo from "../catalog/code/components/agent-trail";
import AgentTreeDemo from "../catalog/code/components/agent-tree/demo";
import AgentWorkbenchDemo from "../catalog/code/components/agent-workbench";
import ApprovalCardDemo from "../catalog/code/components/approval-card";
import ApprovalGatesDemo from "../catalog/code/components/approval-gates";
import BillingScheduleDemo from "../catalog/code/components/billing-schedule";
import BreakdownChartDemo from "../catalog/code/components/breakdown-chart/demo";
import ComboboxDemo from "../catalog/code/components/combobox";
import CommandMenuDemo from "../catalog/code/components/command-menu/demo";
import CommentsPanelDemo from "../catalog/code/components/comments-panel";
import CommitTrailDemo from "../catalog/code/components/commit-trail";
import DataTableDemo from "../catalog/code/components/data-table/demo";
import DateRangePickerDemo from "../catalog/code/components/date-range-picker";
import DiffTimelineDemo from "../catalog/code/components/diff-timeline";
import DropzoneDemo from "../catalog/code/components/dropzone";
import FlowBuilderDemo from "../catalog/code/components/flow-builder";
import GuardrailFunnelDemo from "../catalog/code/components/guardrail-funnel";
import HandoffRelayDemo from "../catalog/code/components/handoff-relay";
import HandoffSwimlanesDemo from "../catalog/code/components/handoff-swimlanes/demo";
import InlineDiffDemo from "../catalog/code/components/inline-diff/demo";
import IntegrationPickerDemo from "../catalog/code/components/integration-picker/demo";
import IntegrationSettingsDemo from "../catalog/code/components/integration-settings";
import JudgeBracketDemo from "../catalog/code/components/judge-bracket";
import AutonomyDialDemo from "../catalog/code/components/autonomy-dial";
import AwaySummaryDemo from "../catalog/code/components/away-summary";
import CitedAnswerDemo from "../catalog/code/components/cited-answer";
import CollaborationStreamDemo from "../catalog/code/components/collaboration-stream/demo";
import CompactBreakdownDemo from "../catalog/code/components/compact-breakdown";
import ConflictRadarDemo from "../catalog/code/components/conflict-radar";
import ContextCompactionDemo from "../catalog/code/components/context-compaction";
import ContextMapDemo from "../catalog/code/components/context-map/demo";
import ContextWindowDemo from "../catalog/code/components/context-window/demo";
import CostWaterfallDemo from "../catalog/code/components/cost-waterfall";
import CriticalPathDemo from "../catalog/code/components/critical-path";
import DecisionCardDemo from "../catalog/code/components/decision-card";
import DecisionTableDemo from "../catalog/code/components/decision-table";
import DecisionTreeDemo from "../catalog/code/components/decision-tree";
import DeepResearchProgressDemo from "../catalog/code/components/deep-research-progress";
import DelegateBoardDemo from "../catalog/code/components/delegate-board";
import ExperimentCardDemo from "../catalog/code/components/experiment-card";
import FallbackChainDemo from "../catalog/code/components/fallback-chain";
import FanOutGridDemo from "../catalog/code/components/fan-out-grid";
import AgentMonitorDemo from "../catalog/code/components/agent-monitor";
import AgentQueueDemo from "../catalog/code/components/agent-queue";
import AgentSequenceDemo from "../catalog/code/components/agent-sequence/demo";
import AvatarDemo from "../catalog/code/components/avatar/demo";
import BadgeDemo from "../catalog/code/components/badge/demo";
import BreadcrumbDemo from "../catalog/code/components/breadcrumb/demo";
import { Button } from "../catalog/code/components/button";
import ButtonDemo from "../catalog/code/components/button/demo";
import CardDemo from "../catalog/code/components/card/demo";
import ChangeSummaryDemo from "../catalog/code/components/change-summary/demo";
import CheckboxDemo from "../catalog/code/components/checkbox/demo";
import CodeBlockDemo from "../catalog/code/components/code-block/demo";
import ColorPickerDemo from "../catalog/code/components/color-picker/demo";
import CommentThreadDemo from "../catalog/code/components/comment-thread/demo";
import ContextMenuDemo from "../catalog/code/components/context-menu/demo";
import DatePickerDemo from "../catalog/code/components/date-picker/demo";
import DecisionInboxDemo from "../catalog/code/components/decision-inbox/demo";
import DialogDemo from "../catalog/code/components/dialog/demo";
import { DropdownMenu } from "../catalog/code/components/dropdown-menu";
import { EmailDraft } from "../catalog/code/components/email-draft";
import { EmptyState } from "../catalog/code/components/empty-state";
import { FilterMenu } from "../catalog/code/components/filter-menu";
import { FormField } from "../catalog/code/components/form-field";
import { HoverCard } from "../catalog/code/components/hover-card";
import { IconButton } from "../catalog/code/components/icon-button";
import { Kbd } from "../catalog/code/components/kbd";
import { MessageActions } from "../catalog/code/components/message-actions";
import { NotificationStack } from "../catalog/code/components/notification-stack";
import { NumberInput } from "../catalog/code/components/number-input";
import { OtpInput } from "../catalog/code/components/otp-input";
import { Pagination } from "../catalog/code/components/pagination";
import { Popover } from "../catalog/code/components/popover";
import { ProfileMenu } from "../catalog/code/components/profile-menu";
import { ProgressTracker } from "../catalog/code/components/progress-tracker";
import { Rating } from "../catalog/code/components/rating";
import { ReactionBar } from "../catalog/code/components/reaction-bar";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "../catalog/code/components/resizable";
import { ScrollArea } from "../catalog/code/components/scroll-area";
import { SegmentedControl } from "../catalog/code/components/segmented-control";
import { Select } from "../catalog/code/components/select";
import { Separator } from "../catalog/code/components/separator";
import { Skeleton } from "../catalog/code/components/skeleton";
import { SmartRecommendation } from "../catalog/code/components/smart-recommendation";
import { Spinner } from "../catalog/code/components/spinner";
import { Switch } from "../catalog/code/components/switch";
import { TagInput } from "../catalog/code/components/tag-input";
import { TextArea } from "../catalog/code/components/text-area";
import { TextField } from "../catalog/code/components/text-field";
import { ThinkingLoader } from "../catalog/code/components/thinking-loader";
import { TimePicker } from "../catalog/code/components/time-picker";
import { TipsPanel } from "../catalog/code/components/tips-panel";
import { ToggleGroup } from "../catalog/code/components/toggle-group";
import { ToolCallCard } from "../catalog/code/components/tool-call-card";
import { Tooltip } from "../catalog/code/components/tooltip";
import { TreeView } from "../catalog/code/components/tree-view";
import { KpiChart } from "../catalog/code/components/kpi-chart";
import { LatencyRange } from "../catalog/code/components/latency-range";
import { MemoryGraph } from "../catalog/code/components/memory-graph";
import { MemoryPanel } from "../catalog/code/components/memory-panel";
import { MeteringChart } from "../catalog/code/components/metering-chart";
import { ModelPicker } from "../catalog/code/components/model-picker";
import { ModelRouter } from "../catalog/code/components/model-router";
import { ModelUsage } from "../catalog/code/components/model-usage";
import { ParallelAttempts } from "../catalog/code/components/parallel-attempts";
import { PermissionRequest } from "../catalog/code/components/permission-request";
import { PetriNet } from "../catalog/code/components/petri-net";
import { PlanVsActual } from "../catalog/code/components/plan-vs-actual";
import { ProjectCard } from "../catalog/code/components/project-card";
import { PromptLibrary } from "../catalog/code/components/prompt-library";
import { RateLimitPlanner } from "../catalog/code/components/rate-limit-planner";
import { ReasoningSummary } from "../catalog/code/components/reasoning-summary";
import { RepoMap } from "../catalog/code/components/repo-map";
import { ResponseStream } from "../catalog/code/components/response-stream";
import { ReviewCenter } from "../catalog/code/components/review-center";
import { RootCauseTree } from "../catalog/code/components/root-cause-tree";
import { RunControls } from "../catalog/code/components/run-controls";
import { RunTransit } from "../catalog/code/components/run-transit";
import { RunWindow } from "../catalog/code/components/run-window";
import { RunningNow } from "../catalog/code/components/running-now";
import { ScheduledRuns } from "../catalog/code/components/scheduled-runs";
import { SetupGuide } from "../catalog/code/components/setup-guide";
import { StatCard } from "../catalog/code/components/stat-card";
import { StepperForm } from "../catalog/code/components/stepper-form";
import { Toaster } from "../catalog/code/components/toaster";
import { TokenBudget } from "../catalog/code/components/token-budget";
import { TokenFlow } from "../catalog/code/components/token-flow";
import { ToolAccessMap } from "../catalog/code/components/tool-access-map";
import { ToolActivity } from "../catalog/code/components/tool-activity";
import { ToolCallsNetwork } from "../catalog/code/components/tool-calls-network";
import { TraceWaterfall } from "../catalog/code/components/trace-waterfall";
import { TrendChart } from "../catalog/code/components/trend-chart";
import { UsageMeter } from "../catalog/code/components/usage-meter";
import { VoiceSession } from "../catalog/code/components/voice-session";
import { AgentTeam } from "../catalog/code/illustrations/agent-team";
import { CoverFlow } from "../catalog/code/illustrations/cover-flow";
import { EmptyCalendar } from "../catalog/code/illustrations/empty-calendar";
import { EnrichmentOrbit } from "../catalog/code/illustrations/enrichment-orbit";
import { FrostCloud } from "../catalog/code/illustrations/frost-cloud";
import { GhostedChat } from "../catalog/code/illustrations/ghosted-chat";
import { GlowCloud } from "../catalog/code/illustrations/glow-cloud";
import { IntegrationBeam } from "../catalog/code/illustrations/integration-beam";
import { IntegrationGrid } from "../catalog/code/illustrations/integration-grid";
import { LayerStack } from "../catalog/code/illustrations/layer-stack";
import { LeadSourcing } from "../catalog/code/illustrations/lead-sourcing";
import { LogoCluster } from "../catalog/code/illustrations/logo-cluster";
import { ModelOrbit } from "../catalog/code/illustrations/model-orbit";
import { ModelWheel } from "../catalog/code/illustrations/model-wheel";
import { RegionDach } from "../catalog/code/illustrations/region-dach";
import { SideFolder } from "../catalog/code/illustrations/side-folder";
import { TabOverload } from "../catalog/code/illustrations/tab-overload";
import { TeamInvite } from "../catalog/code/illustrations/team-invite";
import { GridBackground } from "../catalog/code/motion/grid-background";
import { NumberTicker } from "../catalog/code/motion/number-ticker";
import { ShimmerText } from "../catalog/code/motion/shimmer-loader";
import { TextReveal } from "../catalog/code/motion/text-reveal";
import AiAnswerDemo from "../catalog/code/components/ai-answer";
import ChatComposerDemo from "../catalog/code/components/chat-composer";
import ThinkingStateDemo from "../catalog/code/components/thinking-state/demo";
import WritingAssistantDemo from "../catalog/code/components/writing-assistant";
import { Icon } from "./icons";

const options = [{ value: "overview", label: "Overview" }, { value: "activity", label: "Activity" }, { value: "tasks", label: "Tasks" }];
const menu = [{ label: "Open project" }, { label: "Duplicate" }, { label: "Archive", danger: true }];
const avatar = "/catalog/demo-avatar.svg";
const panel = "w-72 max-w-full";

function PaginationExample() {
  const [page, setPage] = useState(2);
  return <Pagination compact page={page} pageCount={7} onPageChange={setPage} />;
}

function PopoverExample() {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  return <><Button ref={anchor} onClick={() => setOpen(!open)}>Project settings</Button><Popover anchor={anchor} open={open} onClose={() => setOpen(false)} title="Settings">Review project preferences.</Popover></>;
}

const examples: Record<string, ReactNode> = {
  "components/agent-checkpoints": <AgentCheckpoints />,
  "components/agent-cursors": <AgentCursorsDemo />,
  "components/agent-finder": <AgentFinderDemo />,
  "components/agent-flame-graph": <AgentFlameGraphDemo />,
  "components/agent-findings": <AgentFindingsDemo />,
  "components/agent-fleet": <AgentFleetDemo />,
  "components/agent-graph": <AgentGraphDemo />,
  "components/agent-handoff": <AgentHandoffDemo />,
  "components/agent-inbox": <AgentInboxDemo />,
  "components/agent-issue-stack": <AgentIssueStackDemo />,
  "components/agent-ledger": <AgentLedgerDemo />,
  "components/agent-lanes": <AgentLanesDemo />,
  "components/agent-loop": <AgentLoopDemo />,
  "components/agent-org-chart": <AgentOrgChartDemo />,
  "components/agent-overlap-map": <AgentOverlapMapDemo />,
  "components/agent-plan": <AgentPlanDemo />,
  "components/agent-recap": <AgentRecapDemo />,
  "components/agent-router": <AgentRouterDemo />,
  "components/agent-state-machine": <AgentStateMachineDemo />,
  "components/agent-steering": <AgentSteeringDemo />,
  "components/agent-time-split": <AgentTimeSplitDemo />,
  "components/agent-timing": <AgentTimingDemo />,
  "components/agent-trail": <AgentTrailDemo />,
  "components/agent-tree": <AgentTreeDemo />,
  "components/agent-workbench": <AgentWorkbenchDemo />,
  "components/approval-card": <ApprovalCardDemo />,
  "components/approval-gates": <ApprovalGatesDemo />,
  "components/billing-schedule": <BillingScheduleDemo />,
  "components/breakdown-chart": <BreakdownChartDemo />,
  "components/combobox": <ComboboxDemo />,
  "components/command-menu": <CommandMenuDemo />,
  "components/comments-panel": <CommentsPanelDemo />,
  "components/commit-trail": <CommitTrailDemo />,
  "components/data-table": <DataTableDemo />,
  "components/date-range-picker": <DateRangePickerDemo />,
  "components/diff-timeline": <DiffTimelineDemo />,
  "components/dropzone": <DropzoneDemo />,
  "components/flow-builder": <FlowBuilderDemo />,
  "components/guardrail-funnel": <GuardrailFunnelDemo />,
  "components/handoff-relay": <HandoffRelayDemo />,
  "components/handoff-swimlanes": <HandoffSwimlanesDemo />,
  "components/inline-diff": <InlineDiffDemo />,
  "components/integration-picker": <IntegrationPickerDemo />,
  "components/integration-settings": <IntegrationSettingsDemo />,
  "components/judge-bracket": <JudgeBracketDemo />,
  "components/autonomy-dial": <AutonomyDialDemo />,
  "components/away-summary": <AwaySummaryDemo />,
  "components/cited-answer": <CitedAnswerDemo />,
  "components/collaboration-stream": <CollaborationStreamDemo />,
  "components/compact-breakdown": <CompactBreakdownDemo />,
  "components/conflict-radar": <ConflictRadarDemo />,
  "components/context-compaction": <ContextCompactionDemo />,
  "components/context-map": <ContextMapDemo />,
  "components/context-window": <ContextWindowDemo />,
  "components/cost-waterfall": <CostWaterfallDemo />,
  "components/critical-path": <CriticalPathDemo />,
  "components/decision-card": <DecisionCardDemo />,
  "components/decision-table": <DecisionTableDemo />,
  "components/decision-tree": <DecisionTreeDemo />,
  "components/deep-research-progress": <DeepResearchProgressDemo />,
  "components/delegate-board": <DelegateBoardDemo />,
  "components/experiment-card": <ExperimentCardDemo />,
  "components/fallback-chain": <FallbackChainDemo />,
  "components/fan-out-grid": <FanOutGridDemo />,
  "components/agent-metro-map": <AgentMetroMapDemo />,
  "components/agent-monitor": <AgentMonitorDemo />,
  "components/agent-queue": <AgentQueueDemo />,
  "components/agent-sequence": <AgentSequenceDemo />,
  "components/ai-answer": <AiAnswerDemo />,
  "components/chat-composer": <ChatComposerDemo />,
  "components/thinking-state": <ThinkingStateDemo />,
  "components/writing-assistant": <WritingAssistantDemo />,
  "blocks/logo-marquee": <LogoMarquee logos={[{ name: "Confluence", svg: <Icon name="logo" /> }, { name: "Studio", svg: <Icon name="grid" /> }, { name: "Orbit", svg: <Icon name="sun" /> }]} labels="beside" />,
  "blocks/testimonial-wall": <TestimonialWall columns={1} items={[{ name: "Jamie Park", role: "Designer", quote: "We found what we needed in minutes." }, { name: "Alex Lane", role: "Engineer", quote: "It fits right into our workflow." }]} />,
  "components/avatar": <AvatarDemo />,
  "components/badge": <BadgeDemo />,
  "components/breadcrumb": <BreadcrumbDemo />,
  "components/button": <ButtonDemo />,
  "components/card": <CardDemo />,
  "components/change-summary": <ChangeSummaryDemo />,
  "components/checkbox": <CheckboxDemo />,
  "components/code-block": <CodeBlockDemo />,
  "components/color-picker": <ColorPickerDemo />,
  "components/comment-thread": <CommentThreadDemo />,
  "components/context-menu": <ContextMenuDemo />,
  "components/date-picker": <DatePickerDemo />,
  "components/decision-inbox": <DecisionInboxDemo />,
  "components/dialog": <DialogDemo />,
  "components/dropdown-menu": <DropdownMenu items={menu} trigger={({ triggerProps }) => <Button variant="secondary" {...triggerProps}>Actions</Button>} />,
  "components/email-draft": <EmailDraft reference="INV-1024" account="Orbit Studio" amount="$180" />,
  "components/empty-state": <EmptyState title="No runs yet" text="Start an agent run to see its progress here." action={<Button>Start a run</Button>} />,
  "components/filter-menu": <FilterMenu groups={[{ id: "status", label: "Status", options: options.map(({ value, label }) => ({ id: value, value, label })) }]} />,
  "components/form-field": <FormField label="Agent name" hint="A name your team will recognize.">{(props) => <input {...props} placeholder="Example agent" className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm" />}</FormField>,
  "components/hover-card": <HoverCard content={<span className="p-2 text-sm">Confluence workspace</span>}><Button variant="secondary">Hover me</Button></HoverCard>,
  "components/icon-button": <IconButton icon={<Icon name="copy" />} label="Copy" variant="secondary" />,
  "components/kbd": <Kbd keys={["Ctrl", "K"]} />,
  "components/message-actions": <MessageActions text="Here’s your weekly report." versions={3} />,
  "components/notification-stack": <NotificationStack notices={[{ id: "1", title: "Run complete", text: "Your report is ready." }, { id: "2", title: "New comment", text: "Jamie left a note." }]} />,
  "components/number-input": <NumberInput label="Daily limit" defaultValue={120} min={0} max={500} />,
  "components/otp-input": <OtpInput label="Verification code" defaultValue="42" separator />,
  "components/pagination": <PaginationExample />,
  "components/popover": <PopoverExample />,
  "components/profile-menu": <ProfileMenu name="Jamie Park" email="jamie@example.com" />,
  "components/progress-tracker": <ProgressTracker title="Preparing report" steps={[{ id: "1", label: "Read sources", done: true }, { id: "2", label: "Summarize results" }]} />,
  "components/rating": <Rating defaultValue={4} />,
  "components/reaction-bar": <ReactionBar />,
  "components/resizable": <ResizablePanelGroup className="h-24 w-72 rounded-lg border border-line"><ResizablePanel className="grid place-items-center">Sources</ResizablePanel><ResizableHandle /><ResizablePanel className="grid place-items-center">Result</ResizablePanel></ResizablePanelGroup>,
  "components/scroll-area": <ScrollArea maxHeight={115} className={panel}>{Array.from({ length: 8 }, (_, i) => <p key={i} className="border-b border-line p-2 text-sm">Activity {i + 1}</p>)}</ScrollArea>,
  "components/segmented-control": <SegmentedControl options={options} defaultValue="overview" aria-label="Workspace view" />,
  "components/select": <Select label="Workspace view" options={options} defaultValue="overview" />,
  "components/separator": <div className={panel}><Separator label="Or continue with" /></div>,
  "components/skeleton": <div className="flex w-56 items-center gap-3"><Skeleton width={35} height={35} radius="50%" /><div className="flex-1 space-y-2"><Skeleton line /><Skeleton line width="60%" /></div></div>,
  "components/smart-recommendation": <SmartRecommendation defaultOpen options={[{ id: "1", label: "Review authorization", reason: "This run touched a restricted tool.", signal: 2 }]} />,
  "components/spinner": <Spinner size={24} label="Loading" />,
  "components/switch": <Switch label="Allow notifications" defaultChecked />,
  "components/tag-input": <TagInput label="Topics" defaultValue={["Agents", "Research"]} />,
  "components/text-area": <TextArea label="Notes" defaultValue="Summarize the latest changes." minRows={2} />,
  "components/text-field": <TextField label="Workspace" placeholder="Workspace name" defaultValue="Confluence" clearable />,
  "components/thinking-loader": <ThinkingLoader phases={["Comparing pricing", "Reading sources", "Preparing answer"]} loop />,
  "components/time-picker": <TimePicker label="Start time" defaultValue="09:30" />,
  "components/tips-panel": <TipsPanel tips={[{ id: "1", title: "Connect a tool", description: "Give your agent the context it needs.", action: "Connect", primary: true }]} />,
  "components/toggle-group": <ToggleGroup type="single" items={options} defaultValue="overview" aria-label="View" />,
  "components/tool-call-card": <ToolCallCard name="search_sources" summary="Read three documents" status="success" duration={1200} result={{ matched: 3 }} />,
  "components/tooltip": <Tooltip content="Copy to clipboard" shortcut="Ctrl+C"><IconButton icon={<Icon name="copy" />} label="Copy" /></Tooltip>,
  "components/tree-view": <TreeView defaultExpanded={["docs"]} items={[{ id: "docs", label: "Documents", children: [{ id: "notes", label: "notes.md" }, { id: "report", label: "report.md" }] }]} aria-label="Files" />,
  "components/kpi-chart": <KpiChart />,
  "components/latency-range": <LatencyRange />,
  "components/memory-graph": <MemoryGraph />,
  "components/memory-panel": <MemoryPanel />,
  "components/metering-chart": <MeteringChart />,
  "components/model-picker": <ModelPicker />,
  "components/model-router": <ModelRouter />,
  "components/model-usage": <ModelUsage />,
  "components/parallel-attempts": <ParallelAttempts />,
  "components/permission-request": <PermissionRequest />,
  "components/petri-net": <PetriNet />,
  "components/plan-vs-actual": <PlanVsActual />,
  "components/project-card": <ProjectCard />,
  "components/prompt-library": <PromptLibrary />,
  "components/rate-limit-planner": <RateLimitPlanner />,
  "components/reasoning-summary": <ReasoningSummary />,
  "components/repo-map": <RepoMap />,
  "components/response-stream": <ResponseStream />,
  "components/review-center": <ReviewCenter />,
  "components/root-cause-tree": <RootCauseTree />,
  "components/run-controls": <RunControls />,
  "components/run-transit": <RunTransit />,
  "components/run-window": <RunWindow />,
  "components/running-now": <RunningNow />,
  "components/scheduled-runs": <ScheduledRuns />,
  "components/setup-guide": <SetupGuide onEdit={() => {}} />,
  "components/stat-card": <StatCard />,
  "components/stepper-form": <StepperForm />,
  "components/toaster": <Toaster />,
  "components/token-budget": <TokenBudget />,
  "components/token-flow": <TokenFlow />,
  "components/tool-access-map": <ToolAccessMap />,
  "components/tool-activity": <ToolActivity />,
  "components/tool-calls-network": <ToolCallsNetwork />,
  "components/trace-waterfall": <TraceWaterfall />,
  "components/trend-chart": <TrendChart />,
  "components/usage-meter": <UsageMeter />,
  "components/voice-session": <VoiceSession />,
  "illustrations/agent-team": <AgentTeam members={[{ role: "Research", avatar }, { role: "Review", avatar }, { role: "Plan", avatar }]} />,
  "illustrations/cover-flow": <CoverFlow itemWidth={128} itemHeight={150} items={options.map(({ value, label }) => ({ id: value, title: label, cover: <div className="grid size-full place-items-center bg-accent/20 font-medium">{label}</div> }))} />,
  "illustrations/empty-calendar": <EmptyCalendar />,
  "illustrations/enrichment-orbit": <EnrichmentOrbit />,
  "illustrations/frost-cloud": <FrostCloud followPointer={false} />,
  "illustrations/ghosted-chat": <GhostedChat />,
  "illustrations/glow-cloud": <GlowCloud followPointer={false} />,
  "illustrations/integration-beam": <IntegrationBeam />,
  "illustrations/integration-grid": <IntegrationGrid />,
  "illustrations/layer-stack": <LayerStack />,
  "illustrations/lead-sourcing": <LeadSourcing />,
  "illustrations/logo-cluster": <LogoCluster />,
  "illustrations/model-orbit": <ModelOrbit />,
  "illustrations/model-wheel": <ModelWheel />,
  "illustrations/region-dach": <RegionDach />,
  "illustrations/side-folder": <SideFolder />,
  "illustrations/tab-overload": <TabOverload />,
  "illustrations/team-invite": <TeamInvite avatars={[{ src: avatar, name: "Taylor" }, { src: avatar, name: "Jamie" }, { src: avatar, name: "Alex" }]} />,
  "motion/grid-background": <div className="relative isolate grid h-40 w-64 place-items-center overflow-hidden rounded-xl"><GridBackground><span className="font-medium">Agent workspace</span></GridBackground></div>,
  "motion/number-ticker": <span className="text-4xl tabular-nums"><NumberTicker value={2348} /></span>,
  "motion/shimmer-loader": <ShimmerText>Reading sources…</ShimmerText>,
  "motion/text-reveal": <TextReveal text="Your report is ready." className="text-lg font-medium" />,
};

export default function CatalogExample({ item, thumbnail }: { item: string; thumbnail?: boolean }) {
  return <div data-example={item} className="grid w-full min-w-0 max-w-full grid-cols-1 place-items-center">{item === "components/agent-crew" ? <AgentCrew thumbnail={thumbnail} /> : examples[item] ?? "Preview unavailable."}</div>;
}
