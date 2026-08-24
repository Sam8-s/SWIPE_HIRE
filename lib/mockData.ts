import { Job, SavedJob } from '@/types/job';
import { UserProfile } from '@/types/user';
import { RoadmapItem } from '@/types/roadmap';
import { SkillGapAnalysis } from '@/types/analysis';

export const MOCK_USER: UserProfile = {
  id: 'usr_001',
  name: 'Samyuktha',
  email: 'samyuktha@example.com',
  currentSituation: 'Student',
  currentRole: 'AI & ML Undergraduate',
  yearsExperience: 1,
  education: 'B.Tech CSE (AI & ML), JNTUH',
  skills: ['JavaScript', 'React', 'Python', 'Tailwind CSS', 'Git', 'HTML', 'CSS'],
  targetRoles: ['Full Stack Engineer', 'AI/ML Engineer', 'Frontend Developer'],
  preferredLocation: 'remote',
  salaryMin: 60000,
  salaryMax: 120000,
  profileStrength: 85,
};

export const MOCK_JOBS: Job[] = [
  {
    id: 'job-001',
    title: 'Junior Full Stack Engineer',
    company: 'Vercel',
    location: 'San Francisco, CA (Remote)',
    locationType: 'remote',
    salaryRange: '$80,000 - $110,000',
    experienceLevel: 'junior',
    requiredSkills: ['Next.js', 'React', 'TypeScript', 'Node.js', 'PostgreSQL'],
    description: 'Help us build the future of the web with Next.js and frontend infrastructure.',
    responsibilities: [
      'Build developer-first interfaces using Next.js and React.',
      'Collaborate on edge API routes and modern rendering architectures.',
      'Improve performance and Lighthouse metrics across product pages.'
    ],
    requirements: [
      'Strong proficiency in React and TypeScript.',
      'Familiarity with serverless APIs and relational databases.',
      'Passion for developer tools and UX details.'
    ],
    postedAt: '2 days ago'
  },
  {
    id: 'job-002',
    title: 'Frontend Developer',
    company: 'Linear',
    location: 'San Francisco, CA (Remote)',
    locationType: 'remote',
    salaryRange: '$90,000 - $130,000',
    experienceLevel: 'mid',
    requiredSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'GraphQL'],
    description: 'Craft high-performance, keyboard-first issue tracking software.',
    responsibilities: [
      'Develop fluid interactive UI components with micro-interactions.',
      'Optimize client-side rendering and state synchronization.',
      'Work closely with designers on pixel-perfect details.'
    ],
    requirements: [
      '2+ years building web applications with modern React.',
      'Deep knowledge of CSS, animations, and accessibility.',
      'Experience with TypeScript in large production codebases.'
    ],
    postedAt: '1 day ago'
  },
  {
    id: 'job-003',
    title: 'Associate Machine Learning Engineer',
    company: 'Cohere',
    location: 'Toronto, ON (Hybrid)',
    locationType: 'hybrid',
    salaryRange: '$95,000 - $125,000',
    experienceLevel: 'junior',
    requiredSkills: ['Python', 'PyTorch', 'FastAPI', 'Docker', 'Machine Learning'],
    description: 'Deploy cutting-edge foundation models and build enterprise NLP interfaces.',
    responsibilities: [
      'Integrate LLM endpoints into client-facing SDKs.',
      'Benchmark and evaluate model outputs for accuracy and latency.',
      'Maintain automated data preprocessing pipelines.'
    ],
    requirements: [
      'Proficiency in Python and deep learning frameworks (PyTorch/TensorFlow).',
      'Understanding of Transformer architectures and LLM prompt engineering.',
      'B.S. or M.S. in Computer Science or related technical field.'
    ],
    postedAt: '3 days ago'
  },
  {
    id: 'job-004',
    title: 'Full Stack Web Developer',
    company: 'Notion',
    location: 'New York, NY (Hybrid)',
    locationType: 'hybrid',
    salaryRange: '$100,000 - $140,000',
    experienceLevel: 'mid',
    requiredSkills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Redis'],
    description: 'Work on collaborative workspaces used by millions around the globe.',
    responsibilities: [
      'Develop collaborative block-based document editing tools.',
      'Scale real-time data sync protocols and caching layers.',
      'Build seamless integrations with third-party SaaS services.'
    ],
    requirements: [
      'Solid experience with Node.js and SQL data modeling.',
      'Comfortable with full-stack TypeScript architectures.',
      'Experience with collaborative real-time UI is a plus.'
    ],
    postedAt: '4 days ago'
  },
  {
    id: 'job-005',
    title: 'AI Product Engineer',
    company: 'Perplexity AI',
    location: 'San Francisco, CA (Onsite)',
    locationType: 'onsite',
    salaryRange: '$110,000 - $150,000',
    experienceLevel: 'junior',
    requiredSkills: ['Next.js', 'TypeScript', 'Python', 'Tailwind CSS', 'Vector DB'],
    description: 'Bridge the gap between state-of-the-art AI search models and conversational UI.',
    responsibilities: [
      'Build real-time streaming answer engines and citations interfaces.',
      'Optimize latency for multi-modal generation queries.',
      'Implement structured LLM response parsers and fallback systems.'
    ],
    requirements: [
      'Experience with Next.js App Router and streaming HTTP responses.',
      'Understanding of vector search (Pinecone, pgvector, or Milvus).',
      'High product taste and fast execution capability.'
    ],
    postedAt: 'Just now'
  }
];

export const MOCK_SAVED_JOBS: SavedJob[] = [
  {
    ...MOCK_JOBS[0],
    status: 'NOT_APPLIED',
    readinessScore: 78,
    savedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    ...MOCK_JOBS[1],
    status: 'INTERVIEWING',
    readinessScore: 85,
    savedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

export const MOCK_ANALYSIS: SkillGapAnalysis = {
  missingSkills: [
    { missingSkill: 'TypeScript', frequency: 9, relatedJobs: ['Vercel', 'Linear', 'Notion'] },
    { missingSkill: 'PostgreSQL', frequency: 7, relatedJobs: ['Vercel', 'Notion'] },
    { missingSkill: 'Next.js', frequency: 6, relatedJobs: ['Vercel', 'Perplexity AI'] },
    { missingSkill: 'Docker', frequency: 4, relatedJobs: ['Cohere'] }
  ],
  projects: [
    {
      id: 'proj-1',
      title: 'Real-Time Markdown Collaboration Workspace',
      description: 'Build a document editor using Next.js, PostgreSQL with Supabase RLS, and TypeScript.',
      techStack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
      estimatedWeeks: 3,
      difficulty: 'intermediate'
    },
    {
      id: 'proj-2',
      title: 'AI-Powered Search & RAG Knowledgebase',
      description: 'Implement a semantic retrieval tool indexing documentation using Python and pgvector.',
      techStack: ['Python', 'FastAPI', 'pgvector', 'Next.js'],
      estimatedWeeks: 4,
      difficulty: 'advanced'
    }
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'Meta Front-End Developer Professional Certificate',
      provider: 'Coursera / Meta',
      url: 'https://coursera.org',
      estimatedWeeks: 6,
      relevantSkills: ['React', 'JavaScript', 'Version Control', 'UI/UX']
    },
    {
      id: 'cert-2',
      name: 'AWS Certified Cloud Practitioner',
      provider: 'Amazon Web Services',
      url: 'https://aws.amazon.com/certification/',
      estimatedWeeks: 4,
      relevantSkills: ['Cloud Computing', 'Database Architecture', 'Security']
    }
  ]
};

export const MOCK_ROADMAP_ITEMS: RoadmapItem[] = [
  {
    id: 'rdm-1',
    title: 'Master TypeScript Generics & Strict Mode',
    description: 'Learn advanced typing, utility types, and complete 25 TypeHero challenges.',
    type: 'skill',
    completed: true,
    dueDay: 30,
    position: 0,
    createdAt: new Date().toISOString(),
    proof: {
      itemId: 'rdm-1',
      githubUrl: 'https://github.com/example/ts-drills'
    }
  },
  {
    id: 'rdm-2',
    title: 'Build Full-Stack Next.js 14 Production SaaS',
    description: 'Implement App Router, Server Actions, and Supabase RLS database integration.',
    type: 'project',
    completed: false,
    dueDay: 30,
    position: 1,
    createdAt: new Date().toISOString()
  },
  {
    id: 'rdm-3',
    title: 'Complete Meta Front-End Developer Certificate',
    description: 'Pass all 9 modules and final capstone project.',
    type: 'cert',
    completed: false,
    dueDay: 60,
    position: 0,
    createdAt: new Date().toISOString()
  },
  {
    id: 'rdm-4',
    title: 'Deploy Production Vector DB with FastAPI',
    description: 'Containerize and host on cloud infrastructure.',
    type: 'project',
    completed: false,
    dueDay: 90,
    position: 0,
    createdAt: new Date().toISOString()
  }
];