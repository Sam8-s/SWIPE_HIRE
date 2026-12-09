import type { Job } from '../../../types';
import {
  computeDedupHash,
  detectWorkMode,
  extractSkills,
  fetchWithRetry,
  mapExperienceLevel,
  NormalizedIngestedJob,
  parseSalary,
  stripHtml,
} from '../normalizer';

interface MuseRawJob {
  id?: number | string;
  name?: string;
  publication_date?: string;
  levels?: Array<{ name?: string }>;
  tags?: Array<{ name?: string }>;
  locations?: Array<{ name?: string }>;
  categories?: Array<{ name?: string }>;
  company?: { name?: string; short_name?: string };
  contents?: string;
  refs?: { landing_page?: string };
}

interface MuseResponse {
  results?: MuseRawJob[];
}

export async function fetchMuseJobs(
  maxPages = 3
): Promise<NormalizedIngestedJob[]> {
  const results: NormalizedIngestedJob[] = [];

  for (let page = 1; page <= maxPages; page++) {
    const res = await fetchWithRetry(
      `https://www.themuse.com/api/public/v2/jobs?page=${page}&descending=true`
    );
    if (!res.ok) {
      throw new Error(`The Muse HTTP ${res.status}`);
    }

    const payload = (await res.json()) as MuseResponse;
    const rows = Array.isArray(payload.results) ? payload.results : [];
    if (rows.length === 0) break;

    for (const raw of rows) {
      const sourceId = raw.id != null ? String(raw.id) : '';
      const title = raw.name?.trim();
      const company = raw.company?.name?.trim();
      if (!sourceId || !title || !company) continue;

      const description = stripHtml(raw.contents ?? '');
      const locations = (raw.locations ?? [])
        .map((l) => l.name?.trim())
        .filter((n): n is string => Boolean(n));
      const location = locations[0] || 'United States';
      const levels = (raw.levels ?? [])
        .map((l) => l.name?.trim())
        .filter((n): n is string => Boolean(n));
      const tags = [
        ...(raw.categories ?? [])
          .map((c) => c.name?.trim())
          .filter((n): n is string => Boolean(n)),
        ...(raw.tags ?? [])
          .map((t) => t.name?.trim())
          .filter((n): n is string => Boolean(n)),
      ];
      const skills = extractSkills(tags, description, title);
      const salary = parseSalary({ salaryText: description });

      const job: Job = {
        id: `muse-${sourceId}`,
        title,
        company,
        location,
        country: 'US',
        workMode: detectWorkMode(`${locations.join(' ')} ${title}`),
        employmentType: 'full-time',
        salaryMin: salary.salaryMin,
        salaryMax: salary.salaryMax,
        currency: salary.currency,
        description,
        requirements: [],
        requiredSkills: skills,
        niceToHaveSkills: [],
        experienceLevel: mapExperienceLevel(`${levels.join(' ')} ${title}`),
        postedAt: raw.publication_date
          ? new Date(raw.publication_date).toISOString()
          : new Date().toISOString(),
        tags,
        source: 'muse',
        sourceId,
        applyUrl: raw.refs?.landing_page || undefined,
        isActive: true,
      };

      results.push({
        job,
        dedupHash: computeDedupHash(title, company, location),
        raw: raw as unknown as Record<string, unknown>,
      });
    }
  }

  return results;
}
