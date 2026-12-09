import type { Job } from '../../../types';
import {
  computeDedupHash,
  detectWorkMode,
  extractSkills,
  fetchWithRetry,
  mapEmploymentType,
  mapExperienceLevel,
  NormalizedIngestedJob,
  parseSalary,
  stripHtml,
} from '../normalizer';

interface ArbeitnowRawJob {
  slug?: string;
  company_name?: string;
  title?: string;
  description?: string;
  remote?: boolean;
  url?: string;
  tags?: string[];
  job_types?: string[];
  location?: string;
  created_at?: number;
}

interface ArbeitnowResponse {
  data?: ArbeitnowRawJob[];
}

export async function fetchArbeitnowJobs(
  maxPages = 2
): Promise<NormalizedIngestedJob[]> {
  const results: NormalizedIngestedJob[] = [];

  for (let page = 1; page <= maxPages; page++) {
    const res = await fetchWithRetry(
      `https://www.arbeitnow.com/api/job-board-api?page=${page}`
    );
    if (!res.ok) {
      throw new Error(`Arbeitnow HTTP ${res.status}`);
    }

    const payload = (await res.json()) as ArbeitnowResponse;
    const rows = Array.isArray(payload.data) ? payload.data : [];
    if (rows.length === 0) break;

    for (const raw of rows) {
      const slug = raw.slug?.trim();
      const title = raw.title?.trim();
      const company = raw.company_name?.trim();
      if (!slug || !title || !company) continue;

      const description = stripHtml(raw.description ?? '');
      const location = raw.location?.trim() || (raw.remote ? 'Remote' : 'Europe');
      const tags = Array.isArray(raw.tags) ? raw.tags : [];
      const jobTypes = Array.isArray(raw.job_types) ? raw.job_types : [];
      const skills = extractSkills(tags, description, title);
      const salary = parseSalary({ salaryText: description });
      const postedAt =
        typeof raw.created_at === 'number'
          ? new Date(raw.created_at * 1000).toISOString()
          : new Date().toISOString();

      const job: Job = {
        id: `arbeitnow-${slug}`,
        title,
        company,
        location,
        workMode: detectWorkMode(`${location} ${title}`, raw.remote),
        employmentType: mapEmploymentType(jobTypes.join(' ')),
        salaryMin: salary.salaryMin,
        salaryMax: salary.salaryMax,
        currency: salary.currency,
        description,
        requirements: [],
        requiredSkills: skills,
        niceToHaveSkills: [],
        experienceLevel: mapExperienceLevel(`${title} ${tags.join(' ')}`),
        postedAt,
        tags,
        source: 'arbeitnow',
        sourceId: slug,
        applyUrl: raw.url ?? `https://www.arbeitnow.com/jobs/${slug}`,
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
