import crypto from 'node:crypto';
import type { EmploymentType, ExperienceLevel, Job, WorkMode } from '../../types';

export interface NormalizedIngestedJob {
  job: Job;
  dedupHash: string;
  raw: Record<string, unknown>;
}

const HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&ndash;': '-',
  '&mdash;': '-',
  '&bull;': '*',
};

export function stripHtml(html: string): string {
  if (!html) return '';
  let text = html
    .replace(/<\s*(br|\/p|\/div|\/li|\/h[1-6])\b[^>]*>/gi, '\n')
    .replace(/<\s*li\b[^>]*>/gi, '\n- ')
    .replace(/<[^>]+>/g, ' ');

  text = text.replace(
    /&(amp|lt|gt|quot|#39|apos|nbsp|ndash|mdash|bull);/gi,
    (match) => HTML_ENTITIES[match.toLowerCase()] ?? ' '
  );

  text = text.replace(/&#(\d+);/g, (_, code) => {
    const num = Number(code);
    return Number.isFinite(num) ? String.fromCharCode(num) : ' ';
  });

  return text
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function detectWorkMode(text: string, remoteFlag?: boolean): WorkMode {
  const lower = text.toLowerCase();
  if (lower.includes('hybrid')) return 'hybrid';
  if (remoteFlag === true || lower.includes('remote') || lower.includes('anywhere')) {
    return 'remote';
  }
  if (
    lower.includes('on-site') ||
    lower.includes('onsite') ||
    lower.includes('in-office') ||
    lower.includes('in office')
  ) {
    return 'onsite';
  }
  return remoteFlag === false ? 'onsite' : 'remote';
}

export function mapExperienceLevel(text: string): ExperienceLevel {
  const lower = text.toLowerCase();
  if (/\b(intern|internship)\b/.test(lower)) return 'intern';
  if (/\b(lead|principal|staff|head of|director|architect)\b/.test(lower)) {
    return 'lead';
  }
  if (/\b(senior|sr\.?|iii)\b/.test(lower)) return 'senior';
  if (/\b(mid|mid-level|intermediate|ii)\b/.test(lower)) return 'mid';
  if (/\b(junior|jr\.?|associate)\b/.test(lower)) return 'junior';
  if (/\b(entry|graduate|fresher|new grad)\b/.test(lower)) return 'entry';
  return 'mid';
}

export function mapEmploymentType(text: string): EmploymentType {
  const lower = text.toLowerCase();
  if (lower.includes('intern')) return 'internship';
  if (lower.includes('part-time') || lower.includes('part time')) return 'part-time';
  if (lower.includes('contract') || lower.includes('contractor')) return 'contract';
  if (lower.includes('freelance')) return 'freelance';
  return 'full-time';
}

export function parseSalary(input: {
  salaryText?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  currency?: string | null;
  period?: string | null;
}): { salaryMin?: number; salaryMax?: number; currency: string } {
  let currency = (input.currency || 'USD').toUpperCase();
  let min =
    typeof input.salaryMin === 'number' && input.salaryMin > 0
      ? Math.round(input.salaryMin)
      : undefined;
  let max =
    typeof input.salaryMax === 'number' && input.salaryMax > 0
      ? Math.round(input.salaryMax)
      : undefined;

  if (input.period === 'hourly' && min) {
    min = min * 2080;
    if (max) max = max * 2080;
  } else if (input.period === 'monthly' && min) {
    min = min * 12;
    if (max) max = max * 12;
  }

  if (!min && input.salaryText) {
    const raw = input.salaryText.trim();
    if (raw.includes('€') || /\bEUR\b/i.test(raw)) currency = 'EUR';
    else if (raw.includes('£') || /\bGBP\b/i.test(raw)) currency = 'GBP';
    else if (raw.includes('₹') || /\bINR\b/i.test(raw)) currency = 'INR';

    const matches = Array.from(raw.matchAll(/(\d+(?:[.,]\d+)?)\s*(k)?/gi));
    const nums = matches
      .map((m) => {
        const base = parseFloat(m[1].replace(/,/g, ''));
        if (!Number.isFinite(base)) return 0;
        return m[2] ? Math.round(base * 1000) : Math.round(base);
      })
      .filter((n) => n >= 10000 && n <= 1000000);

    if (nums.length >= 2) {
      min = Math.min(nums[0], nums[1]);
      max = Math.max(nums[0], nums[1]);
    } else if (nums.length === 1) {
      min = nums[0];
    }
  }

  return { salaryMin: min, salaryMax: max, currency };
}

const SKILL_DICTIONARY: Array<{ canonical: string; patterns: RegExp[] }> = [
  { canonical: 'TypeScript', patterns: [/\btypescript\b/i] },
  { canonical: 'JavaScript', patterns: [/\bjavascript\b/i, /\becmascript\b/i] },
  { canonical: 'React', patterns: [/\breact(?:\.js|js)?\b/i] },
  { canonical: 'Next.js', patterns: [/\bnext\.?js\b/i] },
  { canonical: 'Vue.js', patterns: [/\bvue(?:\.js|js)?\b/i] },
  { canonical: 'Angular', patterns: [/\bangular\b/i] },
  { canonical: 'Node.js', patterns: [/\bnode(?:\.js|js)?\b/i] },
  { canonical: 'Python', patterns: [/\bpython\b/i] },
  { canonical: 'FastAPI', patterns: [/\bfastapi\b/i] },
  { canonical: 'Django', patterns: [/\bdjango\b/i] },
  { canonical: 'Flask', patterns: [/\bflask\b/i] },
  { canonical: 'Go', patterns: [/\bgolang\b/i, /\bgo\b/] },
  { canonical: 'Rust', patterns: [/\brust\b/i] },
  { canonical: 'Java', patterns: [/\bjava\b/i] },
  { canonical: 'Spring Boot', patterns: [/\bspring\s*boot\b/i] },
  { canonical: 'C#', patterns: [/\bc#\b/i, /\b\.net\b/i] },
  { canonical: 'C++', patterns: [/\bc\+\+/i] },
  { canonical: 'Ruby', patterns: [/\bruby(?:\s+on\s+rails)?\b/i] },
  { canonical: 'PHP', patterns: [/\bphp\b/i, /\blaravel\b/i] },
  { canonical: 'Swift', patterns: [/\bswift\b/i] },
  { canonical: 'Kotlin', patterns: [/\bkotlin\b/i] },
  { canonical: 'React Native', patterns: [/\breact\s+native\b/i] },
  { canonical: 'Flutter', patterns: [/\bflutter\b/i] },
  { canonical: 'PostgreSQL', patterns: [/\bpostgres(?:ql)?\b/i] },
  { canonical: 'MySQL', patterns: [/\bmysql\b/i] },
  { canonical: 'MongoDB', patterns: [/\bmongodb\b/i] },
  { canonical: 'Redis', patterns: [/\bredis\b/i] },
  { canonical: 'SQL', patterns: [/\bsql\b/i] },
  { canonical: 'GraphQL', patterns: [/\bgraphql\b/i] },
  { canonical: 'REST APIs', patterns: [/\brest(?:ful)?\s*apis?\b/i] },
  { canonical: 'Tailwind CSS', patterns: [/\btailwind(?:\s*css)?\b/i] },
  { canonical: 'CSS', patterns: [/\bcss3?\b/i] },
  { canonical: 'HTML', patterns: [/\bhtml5?\b/i] },
  { canonical: 'Docker', patterns: [/\bdocker\b/i] },
  { canonical: 'Kubernetes', patterns: [/\bkubernetes\b/i, /\bk8s\b/i] },
  { canonical: 'Terraform', patterns: [/\bterraform\b/i] },
  { canonical: 'AWS', patterns: [/\baws\b/i, /\bamazon\s+web\s+services\b/i] },
  { canonical: 'GCP', patterns: [/\bgcp\b/i, /\bgoogle\s+cloud\b/i] },
  { canonical: 'Azure', patterns: [/\bazure\b/i] },
  { canonical: 'Linux', patterns: [/\blinux\b/i] },
  { canonical: 'CI/CD', patterns: [/\bci\s*\/\s*cd\b/i, /\bgithub\s+actions\b/i] },
  { canonical: 'Git', patterns: [/\bgit\b/i] },
  { canonical: 'PyTorch', patterns: [/\bpytorch\b/i] },
  { canonical: 'TensorFlow', patterns: [/\btensorflow\b/i] },
  { canonical: 'Machine Learning', patterns: [/\bmachine\s+learning\b/i] },
  { canonical: 'LLM', patterns: [/\bllms?\b/i, /\blarge\s+language\s+models?\b/i] },
  { canonical: 'Pandas', patterns: [/\bpandas\b/i] },
  { canonical: 'Spark', patterns: [/\bapache\s+spark\b/i, /\bpyspark\b/i] },
  { canonical: 'Figma', patterns: [/\bfigma\b/i] },
  { canonical: 'Design Systems', patterns: [/\bdesign\s+systems?\b/i] },
  { canonical: 'User Research', patterns: [/\buser\s+research\b/i] },
  { canonical: 'Accessibility', patterns: [/\baccessibility\b/i, /\bwcag\b/i] },
  { canonical: 'Product Strategy', patterns: [/\bproduct\s+strategy\b/i] },
  { canonical: 'Agile', patterns: [/\bagile\b/i, /\bscrum\b/i] },
  { canonical: 'Playwright', patterns: [/\bplaywright\b/i] },
  { canonical: 'Cypress', patterns: [/\bcypress\b/i] },
];

export function extractSkills(
  tags: string[],
  description: string,
  title: string
): string[] {
  const found = new Set<string>();
  const combined = `${title}\n${tags.join(' ')}\n${description}`;

  for (const entry of SKILL_DICTIONARY) {
    if (entry.patterns.some((re) => re.test(combined))) {
      found.add(entry.canonical);
    }
  }

  for (const tag of tags) {
    const clean = tag.trim();
    if (
      clean.length >= 2 &&
      clean.length <= 28 &&
      !/^(remote|full[- ]?time|part[- ]?time|contract|engineering|software)$/i.test(
        clean
      )
    ) {
      if (!found.has(clean)) {
        found.add(clean);
      }
    }
    if (found.size >= 12) break;
  }

  return Array.from(found).slice(0, 12);
}

export function computeDedupHash(
  title: string,
  company: string,
  location: string
): string {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const payload = `${norm(title)}|${norm(company)}|${norm(location)}`;
  return crypto.createHash('sha256').update(payload).digest('hex');
}

export async function fetchWithRetry(
  url: string,
  init?: RequestInit,
  maxRetries = 2
): Promise<Response> {
  let attempt = 0;
  let lastError: unknown;

  while (attempt <= maxRetries) {
    try {
      const response = await fetch(url, {
        ...init,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SwipeHireJobIngestor/1.0 (+https://github.com/Sam8-s/SWIPE_HIRE)',
          ...(init?.headers ?? {}),
        },
        cache: 'no-store',
      });

      if (response.status === 429 || response.status >= 500) {
        if (attempt === maxRetries) {
          return response;
        }
        const retryAfter = Number(response.headers.get('retry-after'));
        const delayMs =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 10000)
            : 1000 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, delayMs));
        attempt += 1;
        continue;
      }

      return response;
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries) break;
      await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
      attempt += 1;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`Failed to fetch ${url}`);
}
