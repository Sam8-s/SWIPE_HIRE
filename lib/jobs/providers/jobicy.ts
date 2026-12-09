import type { Job } from '../../../types';
import {
  computeDedupHash,
  extractSkills,
  fetchWithRetry,
  mapEmploymentType,
  mapExperienceLevel,
  NormalizedIngestedJob,
  parseSalary,
  stripHtml,
} from '../normalizer';

interface JobicyRawJob {
  id?: number | string;
  url?: string;
  jobTitle?: string;
  companyName?: string;
  companyLogo?: string;
  jobIndustry?: string[];
  jobType?: string[];
  jobGeo?: string;
  jobLevel?: string;
  jobExcerpt?: string;
  jobDescription?: string;
  pubDate?: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  salaryPeriod?: string | null;
}

interface JobicyResponse {
  jobs?: JobicyRawJob[];
}

export async function fetchJobicyJobs(
  count = 50
): Promise<NormalizedIngestedJob[]> {
  const res = await fetchWithRetry(
    `https://jobicy.com/api/v2/remote-jobs?count=${count}`
  );
  if (!res.ok) {
    throw new Error(`Jobicy HTTP ${res.status}`);
  }

  const payload = (await res.json()) as JobicyResponse;
  const rows = Array.isArray(payload.jobs) ? payload.jobs : [];
  const results: NormalizedIngestedJob[] = [];

  for (const raw of rows) {
    const sourceId = raw.id != null ? String(raw.id) : '';
    const title = raw.jobTitle?.trim();
    const company = raw.companyName?.trim();
    if (!sourceId || !title || !company) continue;

    const description = stripHtml(
      raw.jobDescription ?? raw.jobExcerpt ?? ''
    );
    const location = raw.jobGeo?.trim() || 'Remote (Anywhere)';
    const tags = Array.isArray(raw.jobIndustry) ? raw.jobIndustry : [];
    const jobTypes = Array.isArray(raw.jobType) ? raw.jobType : [];
    const skills = extractSkills(tags, description, title);
    const salary = parseSalary({
      salaryMin: raw.salaryMin,
      salaryMax: raw.salaryMax,
      currency: raw.salaryCurrency,
      period: raw.salaryPeriod,
    });

    const job: Job = {
      id: `jobicy-${sourceId}`,
      title,
      company,
      logoUrl: raw.companyLogo || undefined,
      location,
      workMode: 'remote',
      employmentType: mapEmploymentType(jobTypes.join(' ')),
      salaryMin: salary.salaryMin,
      salaryMax: salary.salaryMax,
      currency: salary.currency,
      description,
      requirements: [],
      requiredSkills: skills,
      niceToHaveSkills: [],
      experienceLevel: mapExperienceLevel(
        `${raw.jobLevel ?? ''} ${title}`
      ),
      postedAt: raw.pubDate
        ? new Date(raw.pubDate).toISOString()
        : new Date().toISOString(),
      tags,
      source: 'jobicy',
      sourceId,
      applyUrl: raw.url || undefined,
      isActive: true,
    };

    results.push({
      job,
      dedupHash: computeDedupHash(title, company, location),
      raw: raw as unknown as Record<string, unknown>,
    });
  }

  return results;
}
