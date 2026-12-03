/*
 * Moved: the composer the screens use is components/chat-composer (it now has `foot` and `tray`).
 * This re-export keeps screens that still import StartComposer from here compiling (ai-chat-agents,
 * ai-chat-revenue); import ChatComposer from "../../components/chat-composer" instead and delete this file.
 */
export {
  ChatComposer as StartComposer,
  type ChatComposerProps as StartComposerProps,
  type ChatModel as StartComposerModel,
  type ChatApp as StartComposerApp,
} from "../../components/chat-composer";
