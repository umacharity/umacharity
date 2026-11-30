// Sveltia CMS configuration (Decap-compatible), served at /admin/config.yml.
// Built from project.config.mjs so the repo owner, branch and login URL live in one place.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import project from '../../project.config.mjs';

// Interface wording is a flat key/value file; build one text field per key.
const uiKeys = Object.keys(parse(fs.readFileSync(path.resolve('src/content/ui/en.yaml'), 'utf8')) ?? {});

type Field = Record<string, unknown>;

const PH_HINT =
  'Text in {{TODO: ... }} or {{IMG: ... }} is a placeholder. Replace the whole placeholder with the real content.';

// ---- Field helpers ---------------------------------------------------------
const str = (name: string, label: string, extra: Field = {}): Field => ({ name, label, widget: 'string', hint: PH_HINT, ...extra });
const text = (name: string, label: string, extra: Field = {}): Field => ({
  name, label, widget: 'text', hint: `${PH_HINT} Leave a blank line between paragraphs.`, ...extra,
});
const md = (label = 'Body'): Field => ({ name: 'body', label, widget: 'markdown', hint: PH_HINT });
const num = (name: string, label: string, extra: Field = {}): Field => ({ name, label, widget: 'number', value_type: 'int', ...extra });
const bool = (name: string, label: string, extra: Field = {}): Field => ({ name, label, widget: 'boolean', default: false, ...extra });
const select = (name: string, label: string, options: string[], extra: Field = {}): Field => ({ name, label, widget: 'select', options, ...extra });
const obj = (name: string, label: string, fields: Field[], extra: Field = {}): Field => ({ name, label, widget: 'object', fields, ...extra });
const list = (name: string, label: string, fields: Field[], extra: Field = {}): Field => ({ name, label, widget: 'list', fields, ...extra });
const strings = (name: string, label: string, extra: Field = {}): Field => ({ name, label, widget: 'list', field: str('item', 'Item'), ...extra });
// Dates may still hold a placeholder, so they're edited as text in YYYY-MM-DD form.
const date = (name: string, label: string): Field =>
  str(name, label, { hint: 'Date as YYYY-MM-DD, for example 2026-03-14. Replace any placeholder text.', pattern: ['^(\\d{4}-\\d{2}-\\d{2}|\\{\\{TODO:.*\\}\\})$', 'Use YYYY-MM-DD'] });
const url = (name: string, label: string, extra: Field = {}): Field =>
  str(name, label, { hint: 'Full web address starting with https://. Replace any placeholder text.', ...extra });

/** Image with required alt text. */
const image = (name: string, label: string, extra: Field = {}): Field =>
  obj(name, label, [
    { name: 'src', label: 'Image', widget: 'image', hint: 'Upload an image. Only use photos of people when consent is held.' },
    str('alt', 'Alt text (required)', {
      required: true,
      hint: 'Describe what the image shows for people who cannot see it, in one sentence. Required for every image.',
    }),
  ], extra);

const seo = obj('seo', 'Search and sharing', [
  str('title', 'Page title'),
  text('description', 'Search-result description (140 to 160 characters)'),
  image('ogImage', 'Sharing image (optional)', { required: false }),
], { collapsed: true });

const titled = (name: string, label: string, extra: Field = {}) =>
  list(name, label, [str('title', 'Title'), text('description', 'Description')], extra);

// ---- Collections -----------------------------------------------------------
const settingsFile = {
  name: 'settings',
  label: 'Site settings',
  files: [
    {
      name: 'site',
      label: 'Charity details, contact and logo',
      file: 'src/content/settings/site.yaml',
      fields: [
        str('charityName', 'Charity name'),
        str('shortName', 'Short name'),
        str('tagline', 'Tagline'),
        str('charityNumber', 'Registered charity number'),
        str('companyNumber', 'Company number (or "none")'),
        text('registeredAddress', 'Registered address'),
        list('emails', 'Email addresses', [str('label', 'Label'), str('address', 'Email address (or "none")')]),
        str('phone', 'Phone (or "none")', { required: false }),
        list('social', 'Social media', [str('platform', 'Platform'), url('url', 'Profile link')]),
        obj('contactForm', 'Contact form', [url('endpoint', 'Form service endpoint')]),
        url('safeguardingPolicyUrl', 'Safeguarding policy link'),
        image('logo', 'Logo'),
        obj('funder', 'Funder', [
          str('name', 'Funder name'),
          image('logo', 'Funder logo (official file, unchanged)'),
          list('projects', 'Projects funded', [
            str('name', 'Project name'),
            select('status', 'Status', ['current', 'previous']),
          ]),
        ]),
        image('defaultOgImage', 'Default sharing image'),
      ],
    },
    {
      name: 'ui',
      label: 'Interface wording (menus, buttons, headings)',
      file: 'src/content/ui/en.yaml',
      fields: uiKeys.map((k) => str(k, k)),
    },
  ],
};

const pagesFiles = {
  name: 'pages',
  label: 'Pages',
  files: [
    {
      name: 'home', label: 'Home page', file: 'src/content/home/en.yaml',
      fields: [
        seo,
        obj('hero', 'Introduction', [str('headline', 'Headline'), text('intro', 'Introduction'), image('image', 'Main image')]),
        obj('mission', 'Mission summary', [str('heading', 'Heading'), text('summary', 'Summary')]),
        titled('activities', 'Main activities'),
        { name: 'featuredProjects', label: 'Featured projects', widget: 'relation', collection: 'projects', value_field: 'slug', search_fields: ['title', 'slug'], display_fields: ['title'], multiple: true },
        { name: 'featuredResources', label: 'Featured resources', widget: 'relation', collection: 'resources', value_field: 'slug', search_fields: ['title', 'slug'], display_fields: ['title'], multiple: true },
        obj('resourcesCallout', 'Resource library panel', [str('heading', 'Heading'), text('text', 'Text')]),
        obj('programmeCallout', 'Youth programme panel', [str('heading', 'Heading'), text('text', 'Text'), image('image', 'Image')]),
        obj('contactStrip', 'Contact strip', [str('heading', 'Heading'), text('text', 'Text')]),
      ],
    },
    {
      name: 'about', label: 'About us', file: 'src/content/about/en.yaml',
      fields: [
        seo, text('intro', 'Introduction'), image('image', 'Image'), text('background', 'Background and history'),
        text('mission', 'Mission statement'), titled('values', 'Values'), strings('objectives', 'Objectives'),
        titled('expertise', 'Areas of work and expertise'), text('teamIntro', 'Team introduction'),
        text('trusteesIntro', 'Trustees and governance introduction'),
      ],
    },
    {
      name: 'youth', label: 'Youth Skills Programme', file: 'src/content/youth/en.yaml',
      fields: [
        seo, str('title', 'Programme title'), str('tagline', 'Tagline'), image('heroImage', 'Main image'),
        text('overview', 'Overview'), list('keyFacts', 'Key facts', [str('label', 'Label'), str('value', 'Value')]),
        strings('objectives', 'Objectives'),
        obj('whoFor', "Who it's for", [text('text', 'Text'), text('eligibility', 'Eligibility')]),
        list('workshops', 'Workshops', [str('title', 'Title'), text('summary', 'Summary'), text('evidenceExamples', 'Evidence examples'), str('when', 'When and where')]),
        list('challenges', 'Community challenges', [str('title', 'Title'), text('summary', 'Summary')]),
        text('skillsIntro', 'Skills introduction'),
        list('skills', 'Skills and badges', [str('name', 'Skill'), text('description', 'What earns the badge'), image('badge', 'Badge image')]),
        obj('portfolio', 'Digital portfolio', [text('text', 'Text')]),
        obj('badges', 'Badges', [text('text', 'How badges work'), text('howAwarded', 'How badges are awarded')]),
        obj('certificate', 'Certificate', [text('text', 'Text'), image('image', 'Certificate preview')]),
        obj('parents', 'Parents and carers', [text('text', 'Information'), text('consent', 'Consent'), text('contact', 'Contact')]),
        obj('register', 'Registration', [text('text', 'Text'), str('deadline', 'Deadline'), str('buttonLabel', 'Button label'), url('buttonUrl', 'Button link')]),
        obj('safeguarding', 'Safeguarding and privacy (safeguarding lead sign-off needed)', [
          text('text', 'How we keep young people safe'), text('dsl', 'Designated Safeguarding Lead'),
          text('reportConcern', 'Reporting a concern'), text('privacy', 'Participant information and retention'),
        ]),
      ],
    },
    {
      name: 'portfolio', label: 'Portfolio access page', file: 'src/content/portfolio/en.yaml',
      fields: [
        seo, text('intro', 'Introduction'), titled('steps', 'Steps'),
        text('distribution', 'How participants get their link'), text('lostLink', 'Lost link'),
        titled('sections', 'Portfolio sections'),
        obj('example', 'Example portfolio (fictional content only)', [
          str('heading', 'Heading'), text('text', 'Text'),
          url('embedUrl', 'Example Padlet embed link', { hint: 'ONLY the anonymised example Padlet with fictional content. Never a participant Padlet.' }),
          str('embedTitle', 'Embed title (for screen readers)'),
        ]),
        list('exampleEvidence', 'Example evidence cards (fictional)', [str('section', 'Section'), str('title', 'Title'), text('text', 'Text'), strings('skills', 'Skills')]),
        text('privacy', 'Privacy note'),
      ],
    },
    {
      name: 'contact', label: 'Contact page', file: 'src/content/contact/en.yaml',
      fields: [seo, text('intro', 'Introduction'), text('formIntro', 'Form introduction'), str('responseTime', 'Response time'), text('privacyNote', 'Privacy note')],
    },
  ],
};

const folder = (name: string, label: string, labelSingular: string, folderPath: string, fields: Field[], extra: Field = {}) => ({
  name, label, label_singular: labelSingular, folder: folderPath, create: true, extension: 'md', format: 'frontmatter',
  slug: '{{fields.slug}}', identifier_field: 'slug', summary: '{{title}}', fields, ...extra,
});
const slugField = (hint: string) =>
  str('slug', 'Web address (slug)', { hint, pattern: ['^[a-z0-9]+(-[a-z0-9]+)*$', 'Lower-case letters, numbers and hyphens only'] });

const projects = folder('projects', 'Projects', 'Project', 'src/content/projects/en', [
  str('title', 'Title'), slugField('Used in the page address. Do not change after publishing.'),
  select('status', 'Status', ['current', 'previous']), bool('showFunderLogo', 'Show the funder logo on this project'),
  text('summary', 'Summary'), image('image', 'Image'),
  str('dates', 'Dates'), text('participation', 'Taking part'), strings('partners', 'Partners'),
  text('outcomes', 'Outcomes'), num('order', 'Display order', { default: 0 }), md('Full description'),
]);

const resources = folder('resources', 'Resource library', 'Resource', 'src/content/resources/en', [
  str('title', 'Title'),
  slugField('Permanent page address. Never change it, even when you replace the file, so links keep working.'),
  text('description', 'Description'),
  { name: 'category', label: 'Category', widget: 'relation', collection: 'categories', value_field: '{{slug}}', search_fields: ['name'], display_fields: ['name'] },
  select('format', 'Format', ['PDF', 'Word', 'PowerPoint', 'Excel', 'ZIP', 'Other']),
  str('fileSize', 'File size', { hint: 'For example 4.2 MB. Required before launch.' }),
  url('fileUrl', 'File link (external storage)', {
    hint: `Full link to the file in external storage${project.filesBaseUrl ? `, e.g. ${project.filesBaseUrl}/report.pdf` : ''}. To replace a file, upload the new one and paste its link here; the page address stays the same.`,
  }),
  bool('isLarge', 'Large file (shows a download warning)'),
  date('published', 'Published date'),
  image('cover', 'Cover image', { required: false }),
  md('Longer description (optional)'),
], { summary: '{{title}} ({{format}})' });

const categories = {
  name: 'categories', label: 'Resource categories', label_singular: 'Category', folder: 'src/content/categories/en',
  create: true, extension: 'yaml', format: 'yaml', slug: '{{name}}', identifier_field: 'name',
  fields: [str('name', 'Name'), text('description', 'Description'), num('order', 'Display order', { default: 0 })],
};

const news = folder('news', 'News', 'News post', 'src/content/news/en', [
  str('title', 'Title'), slugField('Used in the page address. Do not change after publishing.'),
  date('date', 'Date'), text('summary', 'Summary'), image('image', 'Image'),
  bool('youthProgramme', 'Show on the youth programme page'), md('Article'),
], { sortable_fields: ['date', 'title'] });

const team = {
  name: 'team', label: 'Team and trustees', label_singular: 'Person', folder: 'src/content/team/en',
  create: true, extension: 'yaml', format: 'yaml', slug: '{{name}}', identifier_field: 'name', summary: '{{name}} ({{group}})',
  fields: [
    str('name', 'Name'), str('role', 'Role'), select('group', 'Group', ['staff', 'trustee']), text('bio', 'Short biography'),
    image('photo', 'Photo (only with consent)', { required: false }), num('order', 'Display order', { default: 0 }),
  ],
};

const legal = {
  ...folder('legal', 'Legal and policy pages', 'Page', 'src/content/legal/en', [
    str('title', 'Title'), slugField('Page address. Do not change.'), text('description', 'Search-result description'),
    date('lastUpdated', 'Last reviewed'), select('owner', 'Owner', ['charity', 'safeguarding']), md('Page text'),
  ]),
  create: false, delete: false,
};

export function buildCmsConfig() {
  const backend: Field = {
    name: 'github',
    repo: project.repo,
    branch: project.branch,
    commit_messages: { create: 'Create {{collection}} "{{slug}}"', update: 'Update {{collection}} "{{slug}}"', delete: 'Delete {{collection}} "{{slug}}"' },
  };
  if (project.cmsAuthUrl) backend.base_url = project.cmsAuthUrl;

  return {
    backend,
    site_url: project.siteUrl + project.base,
    display_url: project.siteUrl + project.base,
    media_folder: 'public/uploads',
    public_folder: '/uploads',
    // Welsh later: add an `i18n` block here (structure: multiple_folders, locales: [en, cy]).
    collections: [pagesFiles, projects, resources, categories, news, team, legal, settingsFile],
  };
}
