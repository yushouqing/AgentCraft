import fs from 'node:fs';
import path from 'node:path';
import { defineCollection, defineConfig, s } from 'velite';
import { isValidIsoCalendarDate, validateContentIntegrity } from './src/lib/content/validate-refs';
import { highlightCode, highlightMarkdownHtml } from './src/lib/syntax/highlight';

const isoDate = s
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD')
  .refine(isValidIsoCalendarDate, 'Invalid calendar date');

const chapters = defineCollection({
  name: 'Chapter',
  pattern: 'stages/**/*.mdx',
  schema: s.object({
    id: s.string(),
    stageSlug: s.string(),
    masteryLevel: s.enum(['L1', 'L2', 'L3', 'L4']),
    stage: s.number().int().min(0).max(6),
    order: s.number().int().min(1),
    title: s.string(),
    subtitle: s.string(),
    estimatedMinutes: s.number().int().min(5),
    maturity: s.enum(['production', 'frontier', 'mixed']),
    shopPilotVersion: s.string().optional(),
    runtimeBadges: s.array(s.string()).default([]),
    prerequisites: s.array(s.string()).default([]),
    csharpAnalogies: s
      .array(
        s.object({
          agentConcept: s.string(),
          csharpEquivalent: s.string(),
          explanation: s.string(),
        })
      )
      .default([]),
    caseIds: s.array(s.string()).min(1),
    labIds: s.array(s.string()).default([]),
    labKind: s.enum(['pyodide', 't1_token_sim', 't1_eval_sandbox', 't1_topology_viz', 't3_cli']).default('pyodide'),
    cliCommand: s.string().optional(),
    starterCode: s.string().default(''),
    challengeCode: s.string().optional(),
    challengeHints: s.array(s.string()).default([]),
    capstoneTitle: s.string().optional(),
    capstoneChecklist: s.array(s.string()).default([]),
    extensionTiers: s.object({
      l1Ids: s.array(s.string()).min(1),
      l2Ids: s.array(s.string()).min(1),
      l3Ids: s.array(s.string()).min(1),
    }),
    quizId: s.string(),
    references: s
      .array(
        s.object({
          title: s.string(),
          source: s.string(),
          url: s.string().optional(),
        })
      )
      .default([]),
    lastReviewedAt: isoDate,
    body: s.markdown().transform((html) => highlightMarkdownHtml(html, true)),
  }),
});

const cases = defineCollection({
  name: 'CaseStudy',
  pattern: 'cases/**/*.yaml',
  schema: s
    .object({
      id: s.string(),
      stage: s.number().int().min(0).max(6),
      difficulty: s.enum(['1', '2', '3']),
      isShopPilot: s.boolean().default(false),
      shopPilotVersion: s.string().optional(),
      title: s.string(),
      maturity: s.enum(['production', 'frontier', 'mixed']),
      context: s.string(),
      failurePattern: s.string(),
      rootCause: s.string(),
      productionFix: s.string(),
      codeLanguage: s.string().optional(),
      antiPatternCode: s.string().optional(),
      fixedCode: s.string().optional(),
      impactMetrics: s.array(s.string()).default([]),
      lastReviewedAt: isoDate,
    })
    .transform((item) => {
      const lang = item.codeLanguage ?? 'python';
      return {
        ...item,
        antiPatternHtml: item.antiPatternCode
          ? highlightCode(item.antiPatternCode.trimEnd(), lang)
          : undefined,
        fixedHtml: item.fixedCode ? highlightCode(item.fixedCode.trimEnd(), lang) : undefined,
      };
    }),
});

const extensions = defineCollection({
  name: 'ExtensionArticle',
  pattern: 'extensions/**/*.mdx',
  schema: s.object({
    id: s.string(),
    stage: s.number().int().min(0).max(6),
    tier: s.enum(['L1', 'L2', 'L3']),
    title: s.string(),
    summary: s.string(),
    maturity: s.enum(['production', 'frontier', 'mixed']),
    readingMinutes: s.number().int().min(1),
    lastReviewedAt: isoDate,
    body: s.markdown().transform((html) => highlightMarkdownHtml(html, false)),
  }),
});

const quizzes = defineCollection({
  name: 'Quiz',
  pattern: 'quizzes/**/*.yaml',
  schema: s.object({
    id: s.string(),
    stage: s.number().int().min(0).max(6),
    questions: s
      .array(
        s.object({
          id: s.string(),
          prompt: s.string(),
          options: s.array(s.string()).min(2),
          correctIndex: s.number().int().min(0),
          explanation: s.string(),
        })
      )
      .min(1),
  }),
});

const techRadar = defineCollection({
  name: 'TechRadarBundle',
  pattern: 'tech-radar/**/*.yaml',
  schema: s.object({
    id: s.string(),
    quarter: s.string(),
    items: s
      .array(
        s.object({
          id: s.string(),
          title: s.string(),
          category: s.enum(['protocol', 'model', 'runtime', 'eval', 'post-training', 'multimodal']),
          ring: s.enum(['adopt', 'trial', 'assess', 'hold']),
          maturity: s.enum(['production', 'frontier']),
          relatedStage: s.number().int().min(0).max(6),
          lastReviewedAt: isoDate,
          summary: s.string(),
          whenToUse: s.string(),
          whenToAvoid: s.string(),
        })
      )
      .min(1),
  }),
});

const drills = defineCollection({
  name: 'DrillsBundle',
  pattern: 'drills.yaml',
  schema: s.object({
    id: s.string(),
    incidents: s
      .array(
        s.object({
          id: s.string(),
          stage: s.number().int().min(0).max(6),
          severity: s.enum(['P0', 'P1']),
          title: s.string(),
          plainSummary: s.string(),
          chapterId: s.string(),
          alertLog: s.string(),
          options: s.array(s.string()).min(3),
          correctIndex: s.number().int().min(0),
          rootCause: s.string(),
          postmortemGate: s.string(),
        })
      )
      .min(1),
    adrs: s
      .array(
        s.object({
          id: s.string(),
          stage: s.number().int().min(0).max(6),
          title: s.string(),
          plainSummary: s.string(),
          chapterId: s.string(),
          constraints: s.array(s.string()).min(2),
          options: s
            .array(
              s.object({
                id: s.string(),
                label: s.string(),
                recommended: s.boolean(),
                scores: s.object({
                  cost: s.number().int().min(0).max(100),
                  latency: s.number().int().min(0).max(100),
                  safety: s.number().int().min(0).max(100),
                  maintainability: s.number().int().min(0).max(100),
                }),
                threeMonthOutcome: s.string(),
              })
            )
            .min(3),
          adrTemplate: s.string(),
        })
      )
      .min(1),
  }),
});

const glossary = defineCollection({
  name: 'GlossaryBundle',
  pattern: 'glossary.yaml',
  schema: s.object({
    id: s.string(),
    terms: s
      .array(
        s.object({
          id: s.string(),
          term: s.string(),
          aliases: s.array(s.string()).min(1),
          stage: s.number().int().min(0).max(6),
          chapterId: s.string(),
          plainExplain: s.string(),
          csharpAnalogy: s.string(),
          pitfall: s.string(),
        })
      )
      .min(1),
  }),
});

function discoverFixtureLabIds(contentRoot: string): string[] {
  const dir = path.join(contentRoot, 'fixtures');
  if (!fs.existsSync(dir)) return [];
  const replays = new Set<string>();
  const scenarios = new Set<string>();
  for (const file of fs.readdirSync(dir)) {
    const match = file.match(/^(.+?)-(replay|scenario)\.json$/);
    if (!match) continue;
    if (match[2] === 'replay') replays.add(match[1]);
    else scenarios.add(match[1]);
  }
  return Array.from(replays).filter((id) => scenarios.has(id));
}

function discoverRegisteredT3LabIds(repoRoot: string): string[] {
  const cliFile = path.join(repoRoot, 'labs', 'packages', 'lab_cli', 'src', 'lab_cli', 'cli.py');
  if (!fs.existsSync(cliFile)) return [];
  const src = fs.readFileSync(cliFile, 'utf-8');
  const registryMatch = src.match(/LAB_REGISTRY[\s\S]*?=\s*\{([\s\S]*?)\n\}/);
  if (!registryMatch) return [];
  return Array.from(registryMatch[1].matchAll(/['"](lab-\d{2}-\d{2})['"]\s*:/g), (m) => m[1]);
}

export default defineConfig({
  root: '../../content',
  output: {
    data: '.velite',
    assets: 'public/static',
    base: '/static/',
    name: '[name]-[hash:6].[ext]',
    clean: true,
  },
  collections: { chapters, cases, extensions, quizzes, techRadar, glossary, drills },
  complete(data) {
    const repoRoot = path.resolve(process.cwd(), '../..');
    const contentRoot = path.join(repoRoot, 'content');
    const fixtures = discoverFixtureLabIds(contentRoot);
    const t3LabIds = discoverRegisteredT3LabIds(repoRoot);
    const result = validateContentIntegrity({
      chapters: data.chapters,
      cases: data.cases,
      extensions: data.extensions,
      quizzes: data.quizzes,
      fixtures,
      t3LabIds,
    });
    if (!result.ok) {
      throw new Error(`Content integrity validation failed:\n- ${result.errors.join('\n- ')}`);
    }

    // Emit static public/search-index.json so RootLayout does not duplicate ~60 KB into every RSC payload
    const sortedChapters = [...data.chapters].sort((a, b) => a.stage - b.stage || a.order - b.order);
    const searchItems = [
      ...sortedChapters.map((ch) => ({
        id: ch.id,
        kind: 'chapter',
        title: `Ch ${ch.stage}.${ch.order} · ${ch.title}`,
        subtitle: ch.subtitle,
        href: `/learn/${ch.stageSlug}/${ch.id}`,
        badge: `${ch.masteryLevel}${ch.shopPilotVersion ? ` · ${ch.shopPilotVersion}` : ''}`,
      })),
      ...data.cases.map((cs) => ({
        id: cs.id,
        kind: 'case',
        title: cs.title,
        subtitle: cs.rootCause,
        href: `/cases#${cs.id}`,
        badge: cs.shopPilotVersion ? `ShopPilot ${cs.shopPilotVersion}` : `Stage ${cs.stage} 案例`,
      })),
      ...data.extensions.map((ext) => {
        const hostChapter = sortedChapters.find((c) => c.stage === ext.stage);
        return {
          id: ext.id,
          kind: 'extension',
          title: `[${ext.tier}] ${ext.title}`,
          subtitle: ext.summary,
          href: hostChapter ? `/learn/${hostChapter.stageSlug}/${hostChapter.id}` : '/learn/stage-00/ch-00-01',
          badge: `Stage ${ext.stage} ${ext.tier}`,
        };
      }),
      ...data.techRadar.flatMap((bundle) =>
        bundle.items.map((r) => ({
          id: r.id,
          kind: 'radar',
          title: r.title,
          subtitle: r.summary,
          href: '/tech-radar',
          badge: r.ring.toUpperCase(),
        }))
      ),
      ...(data.glossary[0]?.terms ?? []).map((term) => ({
        id: `glossary-${term.id}`,
        kind: 'glossary',
        title: `术语 · ${term.term}`,
        subtitle: term.plainExplain,
        href: `/glossary#${term.id}`,
        badge: `S${term.stage} 大白话`,
      })),
    ];
    const publicDir = path.join(process.cwd(), 'public');
    fs.mkdirSync(publicDir, { recursive: true });
    fs.writeFileSync(path.join(publicDir, 'search-index.json'), JSON.stringify(searchItems), 'utf-8');
  },
});
