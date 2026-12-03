/* Adapted from Affect UI (screens/settings-models, screens/settings-security), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import { useEffect, useId, useMemo, useRef, type ReactNode } from "react";
import { Select } from "../../components/select";
import { defaultModels, ModelWheel, type WheelModel } from "../../illustrations/model-wheel";
import { Icon, Skeleton, type HugeIcon } from "../app-shell";
import { Tick02Icon } from "../app-shell/icons";
import { SparklesIcon } from "../agent-chat/icons";

/*
 * The parts of upstream's Settings Models and Settings Security chunks the Preferences screen uses: the workspace's
 * model providers (sample data and logos), the model picker, the "How Auto works" panel with its model wheel, and the
 * focus helpers for removing rows. Those two screens are not ported yet; once they are, import these from them and
 * delete this file.
 */

export type ModelKind = "chat" | "image";
export type ProviderModel = { id: string; name: string; kind: ModelKind; on: boolean; access: string };
export type ModelProvider = { id: string; name: string; region: string; logo: ReactNode; models: ProviderModel[] };

const AnthropicLogo = () => (
  <svg viewBox="0 0 1200 1200" aria-hidden="true">
    <path fill="#D97757" d="M 233.959793 800.214905 L 468.644287 668.536987 L 472.590637 657.100647 L 468.644287 650.738403 L 457.208069 650.738403 L 417.986633 648.322144 L 283.892639 644.69812 L 167.597321 639.865845 L 54.926208 633.825623 L 26.577238 627.785339 L 3.3e-05 592.751709 L 2.73832 575.27533 L 26.577238 559.248352 L 60.724873 562.228149 L 136.187973 567.382629 L 249.422867 575.194763 L 331.570496 580.026978 L 453.261841 592.671082 L 472.590637 592.671082 L 475.328857 584.859009 L 468.724915 580.026978 L 463.570557 575.194763 L 346.389313 495.785217 L 219.543671 411.865906 L 153.100723 363.543762 L 117.181267 339.060425 L 99.060455 316.107361 L 91.248367 266.01355 L 123.865784 230.093994 L 167.677887 233.073853 L 178.872513 236.053772 L 223.248367 270.201477 L 318.040283 343.570496 L 441.825592 434.738342 L 459.946411 449.798706 L 467.194672 444.64447 L 468.080597 441.020203 L 459.946411 427.409485 L 392.617493 305.718323 L 320.778564 181.932983 L 288.80542 130.630859 L 280.348999 99.865845 C 277.369171 87.221436 275.194641 76.590698 275.194641 63.624268 L 312.322174 13.20813 L 332.8591 6.604126 L 382.389313 13.20813 L 403.248352 31.328979 L 434.013519 101.71814 L 483.865753 212.537048 L 561.181274 363.221497 L 583.812134 407.919434 L 595.892639 449.315491 L 600.40271 461.959839 L 608.214783 461.959839 L 608.214783 454.711609 L 614.577271 369.825623 L 626.335632 265.61084 L 637.771851 131.516846 L 641.718201 93.745117 L 660.402832 48.483276 L 697.530334 24.000122 L 726.52356 37.852417 L 750.362549 72 L 747.060486 94.067139 L 732.886047 186.201416 L 705.100708 330.52356 L 686.979919 427.167847 L 697.530334 427.167847 L 709.61084 415.087341 L 758.496704 350.174561 L 840.644348 247.490051 L 876.885925 206.738342 L 919.167847 161.71814 L 946.308838 140.29541 L 997.61084 140.29541 L 1035.38269 196.429626 L 1018.469849 254.416199 L 965.637634 321.422852 L 921.825562 378.201538 L 859.006714 462.765259 L 819.785278 530.41626 L 823.409424 535.812073 L 832.75177 534.92627 L 974.657776 504.724915 L 1051.328979 490.872559 L 1142.818848 475.167786 L 1184.214844 494.496582 L 1188.724854 514.147644 L 1172.456421 554.335693 L 1074.604126 578.496765 L 959.838989 601.449829 L 788.939636 641.879272 L 786.845764 643.409485 L 789.261841 646.389343 L 866.255127 653.637634 L 899.194702 655.409424 L 979.812134 655.409424 L 1129.932861 666.604187 L 1169.154419 692.537109 L 1192.671265 724.268677 L 1188.724854 748.429688 L 1128.322144 779.194641 L 1046.818848 759.865845 L 856.590759 714.604126 L 791.355774 698.335754 L 782.335693 698.335754 L 782.335693 703.731567 L 836.69812 756.885986 L 936.322205 846.845581 L 1061.073975 962.81897 L 1067.436279 991.490112 L 1051.409424 1014.120911 L 1034.496704 1011.704712 L 924.885986 929.234924 L 882.604126 892.107544 L 786.845764 811.48999 L 780.483276 811.48999 L 780.483276 819.946289 L 802.550415 852.241699 L 919.087341 1027.409424 L 925.127625 1081.127686 L 916.671204 1098.604126 L 886.469849 1109.154419 L 853.288696 1103.114136 L 785.073914 1007.355835 L 714.684631 899.516785 L 657.906067 802.872498 L 650.979858 806.81897 L 617.476624 1167.704834 L 601.771851 1186.147705 L 565.530212 1200 L 535.328857 1177.046997 L 519.302124 1139.919556 L 535.328857 1066.550537 L 554.657776 970.792053 L 570.362488 894.68457 L 584.536926 800.134277 L 592.993347 768.724976 L 592.429626 766.630859 L 585.503479 767.516968 L 514.22821 865.369263 L 405.825531 1011.865906 L 320.053711 1103.677979 L 299.516815 1111.812256 L 263.919525 1093.369263 L 267.221497 1060.429688 L 287.114136 1031.114136 L 405.825531 880.107361 L 477.422913 786.52356 L 523.651062 732.483276 L 523.328918 724.671265 L 520.590698 724.671265 L 205.288605 929.395935 L 149.154434 936.644409 L 124.993355 914.01355 L 127.973183 876.885986 L 139.409409 864.80542 L 234.201385 799.570435 L 233.879227 799.8927 Z" />
  </svg>
);

const OpenAILogo = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ color: "#0d0d0d" }}>
    <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z" />
  </svg>
);

const GoogleLogo = () => {
  const id = "gm" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="24" x2="24" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1C7DFF" />
          <stop offset="0.52" stopColor="#1C69FF" />
          <stop offset="1" stopColor="#B04DFF" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${id})`}
        d="M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81"
      />
    </svg>
  );
};

const mistralRows: [number[], string][] = [
  [[0, 4], "#FFD800"],
  [[0, 1, 3, 4], "#FFAF00"],
  [[0, 1, 2, 3, 4], "#FF8205"],
  [[0, 2, 4], "#FA500F"],
  [[0, 4], "#E10500"],
];
const MistralLogo = () => (
  <svg viewBox="-2 -2 29 29" aria-hidden="true">
    {mistralRows.flatMap(([cols, fill], y) =>
      cols.map((x) => <rect key={`${x}-${y}`} x={x * 5} y={y * 5} width="5" height="5" fill={fill} />),
    )}
  </svg>
);

/** The workspace's providers and models, as the Settings Models sample has them */
export const sampleProviders: ModelProvider[] = [
  {
    id: "anthropic",
    name: "Anthropic",
    region: "eu",
    logo: <AnthropicLogo />,
    models: [
      { id: "claude-opus", name: "Claude Opus 5.5", kind: "chat", on: true, access: "Everyone" },
      { id: "claude-sonnet", name: "Claude Sonnet 5.5", kind: "chat", on: true, access: "Everyone" },
      { id: "claude-haiku", name: "Claude Haiku 5.5", kind: "chat", on: true, access: "Everyone" },
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    region: "eu",
    logo: <OpenAILogo />,
    models: [
      { id: "gpt-6", name: "GPT-6", kind: "chat", on: true, access: "Everyone" },
      { id: "gpt-6-mini", name: "GPT-6 mini", kind: "chat", on: true, access: "Everyone" },
      { id: "gpt-5-6", name: "GPT-5.6", kind: "chat", on: false, access: "Everyone" },
      { id: "gpt-image", name: "GPT Image 2", kind: "image", on: true, access: "Everyone" },
    ],
  },
  {
    id: "mistral",
    name: "Mistral",
    region: "eu",
    logo: <MistralLogo />,
    models: [
      { id: "mistral-large", name: "Mistral Large 3", kind: "chat", on: false, access: "Everyone" },
      { id: "mistral-medium", name: "Mistral Medium 3", kind: "chat", on: false, access: "Everyone" },
    ],
  },
  {
    id: "google",
    name: "Google",
    region: "global",
    logo: <GoogleLogo />,
    models: [
      { id: "gemini-pro", name: "Gemini 3 Pro", kind: "chat", on: true, access: "Engineering" },
      { id: "gemini-flash", name: "Gemini 3 Flash", kind: "chat", on: false, access: "Everyone" },
      { id: "imagen", name: "Imagen 5", kind: "image", on: false, access: "Everyone" },
    ],
  },
];

/** A model that is turned on, with its provider */
export type EnabledModel = ProviderModel & { provider: ModelProvider };

export type ModelPickOption = { id: string; name: string; logo?: ReactNode; icon?: HugeIcon };

export type ModelPickProps = {
  /** aria-label of the trigger */
  label: string;
  value: string;
  options: ModelPickOption[];
  /** Placeholder when the value isn't one of the options (default "None"); the pick is disabled without options */
  empty?: string;
  onChange?: (id: string) => void;
};

/** A Select of models: provider logo (or an icon, Sparkles by default) before each name */
export function ModelPick({ label, value, options, empty, onChange }: ModelPickProps) {
  return (
    <Select
      className="ui-sm-pick"
      aria-label={label}
      value={options.some((o) => o.id === value) ? value : null}
      placeholder={empty ?? "None"}
      disabled={!options.length}
      options={options.map((o) => ({
        value: o.id,
        label: o.name,
        icon: o.logo ? <span className="ui-sm-mark">{o.logo}</span> : <Icon icon={o.icon ?? SparklesIcon} size={16} />,
      }))}
      onChange={(id) => onChange?.(id)}
    />
  );
}

/* The wheel shows the provider's product mark under the model's own name */
const wheelNames: Record<string, string> = { anthropic: "Claude", openai: "ChatGPT", google: "Gemini", mistral: "Mistral" };

/** "How Auto works": what Auto does, next to a wheel turning through the chat models it can pick from */
export function AutoPanel({ models, loading }: { models: EnabledModel[]; loading?: boolean }) {
  const ids = models.map((m) => m.id).join();
  const wheel = useMemo(
    () =>
      models.flatMap((m): WheelModel[] => {
        const mark = defaultModels.find((d) => d.name === wheelNames[m.provider.id]);
        return mark ? [{ ...mark, name: m.name }] : [];
      }),
    // Only a change in which models are on rebuilds the wheel
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ids],
  );
  return (
    <div className="ui-sm-auto ui-ss-rise">
      <div className="ui-sm-auto__text">
        <b>How Auto works</b>
        <p>
          Auto picks the model and how long it thinks for each message – the strongest one for hard questions, a fast
          one for quick replies.
        </p>
        <ul>
          <li>
            <Icon icon={Tick02Icon} size={14} />
            The best answer for what it costs
          </li>
          <li>
            <Icon icon={Tick02Icon} size={14} />
            Only models you&apos;ve turned on, hosted in the EU first
          </li>
        </ul>
      </div>
      {loading ? (
        <div className="ui-sm-wheel ui-sm-skel-wheel" data-skel="">
          <Skeleton width="56%" height={8} />
          <Skeleton width="100%" height={44} radius={10} />
          <Skeleton width="56%" height={8} />
        </div>
      ) : (
        wheel.length > 0 && (
          <div className="ui-sm-wheel">
            <ModelWheel
              models={wheel}
              hold={1800}
              label="The chat models Auto can pick from, turning one after another into the middle"
            />
          </div>
        )
      )}
    </div>
  );
}

/**
 * Gives focus back to a trigger when the UI it opened goes away: `const ref = useFocusReturn(open && "clear")`,
 * then `ref("clear")` on the trigger. When the key turns falsy, the element registered under the old key is focused.
 */
export function useFocusReturn(key: string | false | null | undefined) {
  const nodes = useRef<Record<string, HTMLElement | null>>({});
  const last = useRef(key);
  useEffect(() => {
    if (!key && last.current) nodes.current[last.current]?.focus();
    last.current = key;
  }, [key]);
  return (name: string) => (node: HTMLElement | null) => {
    nodes.current[name] = node;
  };
}

/**
 * Before a row's remove button takes its row away: after the update, focus the remove button now at the same index
 * (or the last one); with no rows left, the first button of whatever replaced the list, else the list itself.
 */
export function focusAfterRemove(el: Element | null | undefined, selector = ".ui-ss-remove") {
  const list = el?.closest<HTMLElement>("[role=table], [role=list], section");
  if (!el || !list) return;
  const target = el.closest(selector) ?? el.closest("[role=row], [role=listitem], .ui-sg-row")?.querySelector(selector);
  const index = [...list.querySelectorAll(selector)].indexOf(target as Element);
  const parent = list.parentElement;
  const at = parent ? [...parent.children].indexOf(list) : -1;
  setTimeout(() => {
    if (!list.isConnected) {
      parent?.children[at]?.querySelector<HTMLElement>("button")?.focus();
      return;
    }
    const buttons = [...list.querySelectorAll<HTMLElement>(selector)];
    const next = buttons[Math.max(0, Math.min(index, buttons.length - 1))];
    if (next) {
      next.focus();
      return;
    }
    list.tabIndex = -1;
    list.focus();
  });
}
