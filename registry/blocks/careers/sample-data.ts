/** Made-up roles so the block has something to show. Pass your own through the `jobs` prop. */

export interface CareersJob {
  id: string
  title: string
  department: string
  location: string
  /** 'remote' can be done from anywhere listed in `location`; 'hybrid' means some days in the office. */
  workplace: 'onsite' | 'hybrid' | 'remote'
  type: 'Full-time' | 'Part-time' | 'Contract' | 'Internship'
  /** As you want it shown: "$140k – $175k". */
  salary?: string
  /** One line for the list. */
  summary: string
  /** Paragraphs about the role, on its own page. */
  about: string[]
  responsibilities: string[]
  requirements: string[]
  niceToHave?: string[]
}

/** What the apply form sends. */
export interface CareersApplication {
  name: string
  email: string
  /** A portfolio, LinkedIn or GitHub address, or empty. */
  link: string
  note: string
  resume: File
}

export const sampleJobs: CareersJob[] = [
  {
    id: 'senior-frontend',
    title: 'Senior Frontend Engineer',
    department: 'Engineering',
    location: 'Europe or Americas',
    workplace: 'remote',
    type: 'Full-time',
    salary: '$140k – $175k',
    summary: 'Build the dashboard thousands of teams deploy from, in Vue and TypeScript.',
    about: [
      'The dashboard is where most people meet Northwind: it is how they deploy, roll back and see what their sites are doing. You will own large parts of it, from the first sketch to the release notes.',
      'We are a team of six frontend engineers working closely with design. We ship small changes every day and write things down.',
    ],
    responsibilities: ['Build and maintain the dashboard and its component library', 'Work with design on new features from the first sketch', 'Keep it fast and accessible: we test with screen readers, not just axe', 'Review code and help others grow'],
    requirements: ['Five or more years building web apps', 'Deep knowledge of TypeScript and a modern framework (we use Vue)', 'Care for accessibility and performance', 'Clear writing: most of our discussion is written'],
    niceToHave: ['Experience with design systems', 'Open-source work you can point us to'],
  },
  {
    id: 'platform-engineer',
    title: 'Platform Engineer, Edge',
    department: 'Engineering',
    location: 'Portland, OR',
    workplace: 'hybrid',
    type: 'Full-time',
    salary: '$150k – $190k',
    summary: 'Run the network that serves every site we host, in 30 regions.',
    about: ['Our edge network serves every request for every site we host. You will help keep it fast and boring, and make it cheaper to run.'],
    responsibilities: ['Operate and improve the edge network and its caches', 'Take part in a humane on-call rotation (one week in six)', 'Automate what we still do by hand'],
    requirements: ['Experience running production systems at scale', 'Comfort with Linux, networking and one systems language (we use Go and Rust)'],
  },
  {
    id: 'product-designer',
    title: 'Product Designer',
    department: 'Design',
    location: 'Europe',
    workplace: 'remote',
    type: 'Full-time',
    salary: '€80k – €100k',
    summary: 'Design how developers deploy, debug and pay, from research to the last pixel.',
    about: ['You will work across the product with a small, senior design team, from interviews with customers to the details of a loading state.'],
    responsibilities: ['Lead design for one product area', 'Run research with customers', 'Contribute to our design system'],
    requirements: ['A portfolio that shows how you think, not just how it looks', 'Experience designing for developers or other technical users'],
  },
  {
    id: 'support-engineer',
    title: 'Support Engineer',
    department: 'Customer success',
    location: 'Manila or Singapore',
    workplace: 'remote',
    type: 'Full-time',
    summary: 'Help customers when a deploy goes wrong, and fix the product so it does not happen again.',
    about: ['Support at Northwind is an engineering job. You will answer hard questions, reproduce bugs and fix some of them yourself.'],
    responsibilities: ['Answer customers by email and chat', 'Reproduce and report bugs, with a fix when you can', 'Write and improve our docs'],
    requirements: ['Experience with web hosting, DNS and the HTTP basics', 'Patience and clear writing'],
  },
  {
    id: 'account-executive',
    title: 'Account Executive',
    department: 'Sales',
    location: 'New York, NY',
    workplace: 'onsite',
    type: 'Full-time',
    salary: '$95k base + commission',
    summary: 'Help larger companies move to Northwind, without the hard sell.',
    about: ['You will work with engineering leaders at larger companies to see whether Northwind fits, and help them move if it does.'],
    responsibilities: ['Run the sales process from first call to signature', 'Work with solutions engineers on technical evaluations'],
    requirements: ['Three or more years selling to technical buyers'],
  },
  {
    id: 'design-intern',
    title: 'Design Intern, Summer 2027',
    department: 'Design',
    location: 'Portland, OR',
    workplace: 'hybrid',
    type: 'Internship',
    salary: '$40 / hour',
    summary: 'Twelve weeks on a real project with a mentor, shipped by the end.',
    about: ['You will pair with a designer on one project and ship it before you leave.'],
    responsibilities: ['Design and test one feature with a mentor', 'Present your work to the company'],
    requirements: ['Studying design or a related field', 'A few projects that show your thinking'],
  },
]
