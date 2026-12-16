export type ToolCluster =
  | 'plank-layouts'
  | 'flooring-orders'
  | 'tiles'
  | 'carpet-rolls'
  | 'finishing';

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolStep {
  title: string;
  description: string;
}

export interface WorkedExampleSpec {
  heading: string;
  intro: string;
  inputs: { label: string; value: string }[];
  outputs: { label: string; value: string }[];
  walkthrough: string[];
  disclaimer?: string;
}

export interface ToolDefinition {
  id: string;
  slug: string;
  path: string;
  shortName: string;
  cluster: ToolCluster;
  categoryLabel: string;
  htmlTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  workspaceHeading: string;
  actionLabel: string;
  hasSpatialDiagram: boolean;
  hasCsvExport: boolean;
  hasSvgExport: boolean;
  stepsHeading: string;
  steps: [ToolStep, ToolStep, ToolStep];
  workedExample: WorkedExampleSpec;
  methodHeading: string;
  formulaHeading: string;
  formulaBody: string[];
  limitationHeading: string;
  limitationBody: string[];
  faqHeading: string;
  faqs: ToolFaq[];
  related: { slug: string; reason: string }[];
  status: 'released' | 'draft';
}

export interface KpiMetric {
  label: string;
  value: string;
  sublabel?: string;
}

export interface BreakdownTable {
  headers: string[];
  rows: string[][];
}

export interface ValidationMap {
  [fieldKey: string]: string | undefined;
}
