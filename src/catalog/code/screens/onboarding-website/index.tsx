/* Adapted from Affect UI (screens/onboarding-website), MIT. See /catalog/AFFECTUI-LICENSE.txt. */
"use client";

import "./index.css";

import { OnboardingWebsite, type OnboardingWebsiteProps } from "./onboarding-flow";

export type OnboardingWebsiteScreenProps = OnboardingWebsiteProps;

/**
 * Onboarding / Website – step 1 of the onboarding flow: the company's website and docs domains,
 * with the product preview filling in on the right. The flow's parts live in ./onboarding-flow.
 */
export function OnboardingWebsiteScreen(props: OnboardingWebsiteScreenProps) {
  return <OnboardingWebsite {...props} />;
}

export * from "./onboarding-flow";
