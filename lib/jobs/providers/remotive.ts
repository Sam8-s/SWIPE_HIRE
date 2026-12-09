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

interface RemotiveRawJob {
  id?: number | string;
  url?: string;
  title?: string;
  company_name?: string;
  company_logo?: string;
  category?: string;
  tags?: string[];
  job_type?: string;
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

interface RemotiveResponse {
  jobs?: RemotiveRawJob[];
}

export async function fetchRemotiveJobs(
  limit = 100
): Promise<NormalizedIngestedJob[]> {
  const res = await fetchWithRetry(
    `https://remotive.com/api/remote-jobs?limit=${limit}`
  );
  if (!res.ok) {
    throw new Error(`Remotive HTTP ${res.status}`);
  }

  const payload = (await res.json()) as RemotiveResponse;
  const rows = Array.isArray(payload.jobs) ? payload.jobs : [];
  const results: NormalizedIngestedJob[] = [];

  for (const raw of rows) {
    const sourceId = raw.id != null ? String(raw.id) : '';
    const title = raw.title?.trim();
    const company = raw.company_name?.trim();
    if (!sourceId || !title || !company) continue;

    const description = stripHtml(raw.description ?? '');
    const location = raw.candidate_required_location?.trim() || 'Remote';
    const tags = [
      ...(raw.category ? [raw.category] : []),
      ...(Array.isArray(raw.tags) ? raw.tags : []),
    ];
    const skills = extractSkills(tags, description, title);
    const salary = parseSalary({ salaryText: raw.salary ?? '' });

    const job: Job = {
      id: `remotive-${sourceId}`,
      title,
      company,
      logoUrl: raw.company_logo || undefined,
      location,
      workMode: detectWorkMode(`remote ${location}`, true),
      employmentType: mapEmploymentType(raw.job_type ?? 'full_time'),
      salaryMin: salary.salaryMin,
      salaryMax: salary.salaryMax,
      currency: salary.currency,
      description,
      requirements: [],
      requiredSkills: skills,
      niceToHaveSkills: [],
      experienceLevel: mapExperienceLevel(`${title} ${tags.join(' ')}`),
      postedAt: raw.publication_date
        ? new Date(raw.publication_date).toISOString()
        : new Date().toISOString(),
      tags,
      source: 'remotive',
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
