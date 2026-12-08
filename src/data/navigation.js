const brain = '/assets/cu-ext/clickup.com/images/brain-nav';
const intelligence = [
  { title: 'AI Platform', items: [
    ['Brain²', '/brain/', 'The converged AI workspace', `img:${brain}/brain-platform.svg`],
    ['Super Agents', '/brain/agents/', 'Delegate your work entirely', `img:${brain}/super-agents.svg`],
    ['Artifacts²', '/brain/artifacts/', 'Ship real apps from a prompt', `img:${brain}/artifacts.svg`],
    ['Skills', '/brain/skills/', 'Teach it how your team works', `img:${brain}/skills.svg`]
  ]},
  { title: 'Agents & Automation', items: [
    ['Cloud Agents', '/brain/cloud-agents/'], ['Ambient Agents', '/brain/ambient-agents/'],
    ['Subagents', '/brain/subagents/', '', '', 'New'], ['Agent Workflows', '/brain/workflows/'],
    ['Browser Automation', '/brain/browser-automation/'], ['Process Miner', '/solutions/process-miner/'],
    ['Custom Apps', '/brain/custom-apps/'], ['ClickUp MCP', '/docs/connect-an-ai-assistant-to-clickups-mcp-server/']
  ]},
  { title: 'Brain² Apps', items: [
    ['Brain MAX', '/brain/max/'], ['AI Notetaker', '/brain/ai-notetaker/'],
    ['Talk to Brain', '/brain/voice/'], ['Brain in Slack', '/features/brain-in-slack/']
  ]},
  { title: 'Knowledge & Capture', items: [
    ['Context Engine', '/brain/context-engine/'], ['Enterprise Search', '/brain/enterprise-search/'],
    ['AI Projects', '/brain/projects/', '', '', 'Soon'], ['Creative Studio', '/brain/creative-studio/']
  ]},
  { title: 'Resources', items: [
    ['Pricing', '/pricing/'], ['State of AI', '/research/ai-workforce/'], ['ClickUp Labs', '/labs/']
  ]},
  { title: "What's New", items: [
    ['Artifacts²', '/brain/artifacts/', 'Now live in every workspace', '', '', 'See the gallery →'],
    ['Subagents', '/brain/subagents/', 'Brain² splits up the work', '', '', 'See how →']
  ]}
];

const product = [
  { title: 'Projects', items: [
    ['Tasks', '/features/tasks/', '', 'sprite:tasks'], ['Dashboards', '/features/dashboards/', '', 'sprite:dashboards'],
    ['Board', '/features/kanban-board/', '', 'sprite:views'], ['Gantt', '/features/gantt-chart-view/', '', 'sprite:gantt'],
    ['Views', '/features/views/', '', 'sprite:feature-views'], ['Goals', '/features/goals/', '', 'sprite:goals'],
    ['Sprints', '/features/sprints/', '', 'sprite:sprints']
  ]},
  { title: 'Communication', items: [
    ['Chat', '/features/chat/', '', 'sprite:chat'], ['SyncUp', '/features/sync-up/', '', 'sprite:syncup'],
    ['Inbox', '/features/inbox/', '', 'sprite:inbox'], ['Clips', '/features/clips/', '', 'sprite:clips']
  ]},
  { title: 'Knowledge', items: [
    ['Docs', '/features/docs/', '', 'sprite:docs'], ['Sheets', '/features/sheets/', '', 'sprite:sheets', 'New'],
    ['Notepad', '/features/notepad/', '', 'sprite:notepad'], ['Whiteboards', '/features/whiteboards/', '', 'sprite:whiteboards'],
    ['Mind Maps', '/features/mind-maps/', '', 'sprite:mind-maps'], ['Wiki', '/features/knowledge-management/', '', 'sprite:wiki'],
    ['Forms', '/features/forms/', '', 'sprite:forms']
  ]},
  { title: 'Time', items: [
    ['Calendar', '/features/calendar/', '', 'sprite:calendar'], ['Scheduling', '/features/scheduling/', '', 'sprite:scheduling'],
    ['Automations', '/features/automations/', '', 'sprite:automations'], ['Time tracking', '/features/project-time-tracking/', '', 'sprite:time-tracking']
  ]},
  { title: 'More', items: [
    ['All features', '/features/', '', 'sprite:all-features'], ['Integrations', '/integrations/', '', 'sprite:integrations'],
    ['Downloads', '/download/', '', 'sprite:downloads'], ['Watch demo', '/demo/', '', 'sprite:watch-demo']
  ]}
];

const solutions = [
  { title: 'Teams', items: [
    ['Project management', '/teams/project-management/'], ['Product development', '/teams/software/'],
    ['Operations', '/teams/operations/'], ['IT', '/teams/it-pmo/'], ['Marketing', '/teams/marketing/'],
    ['Human Resources', '/teams/human-resources/'], ['Sales', '/teams/sales/'], ['See all teams →', '/teams/']
  ]},
  { title: 'Companies', items: [
    ['Enterprise', '/enterprise/'], ['Startup', '/teams/startup/'],
    ['Small Business', '/companies/small-business-suite/'], ['Non-profit', '/teams/non-profit/']
  ]},
  { title: 'Industries', items: [
    ['Healthcare', '/teams/health/'], ['Education', '/teams/education/'],
    ['Agency & Services', '/teams/creative-agencies/'], ['Consumer & Retail', '/p/task-management-software/retail-chains/'],
    ['Construction', '/teams/construction/'], ['Government', '/p/task-management-software/government/'],
    ['See all industries →', '/industries/']
  ]},
  { title: 'Featured', items: [
    ['The Small Business Suite', '/companies/small-business-suite/', 'The only software your small business needs', 'card:suite', 'New'],
    ['Custom agent solutions', '/ai-solutions/certified-agents/', 'AI workflows built for your team', 'card:agents']
  ]}
];

const learn = [
  { title: 'Learn', items: [
    ['University', '/university/'], ['Demos', '/demo/'],
    ['Video tutorials', '/videos/'], ['Webinars', '/webinars/']
  ]},
  { title: 'Discover', items: [
    ['Blog', '/blog/'], ['Customer stories', '/customers/'],
    ['Guides', '/general-resources/guides-and-reports/'], ['Kill Work Sprawl', '/research/ai-workforce/']
  ]},
  { title: 'Support', items: [
    ['24/7 Support', '/support-services/'], ['Professional services', '/professional-services/'],
    ['Premium support', '/support-services/'], ['Hire an expert', '/consultants/']
  ]},
  { title: 'Customer Stories', items: [
    ['Cartoon Network doubles output in 50% less time with ClickUp', '/customers/cartoon-network/', '', 'story']
  ]}
];

const footer = [
  { title: 'Brain²', items: [
    ['Brain²', '/brain/'], ['Brain MAX', '/brain/max/'], ['Notetaker', '/brain/ai-notetaker/'],
    ['Talk to Brain', '/brain/voice/'], ['Artifacts²', '/brain/artifacts/'], ['Skills', '/brain/skills/'],
    ['AI Projects', '/brain/projects/'], ['Enterprise Search', '/brain/enterprise-search/'], ['Creative Studio', '/brain/creative-studio/'],
    ['Super Agents', '/brain/agents/'], ['Ambient Agents', '/brain/ambient-agents/'], ['Cloud Agents', '/brain/cloud-agents/'],
    ['Agent Workflows', '/brain/workflows/'], ['Browser Automation', '/brain/browser-automation/']
  ]},
  { title: 'Product', items: [
    ['Product', '/features/'], ['Tasks', '/features/tasks/'], ['Chat', '/features/chat/'], ['Docs & Wikis', '/features/docs/'],
    ['Sheets', '/features/sheets/'], ['Notepad', '/features/notepad/'], ['Whiteboards', '/features/whiteboards/'],
    ['Mind Maps', '/features/mind-maps/'], ['Views', '/features/views/'], ['Calendar', '/features/calendar/'],
    ['Dashboards', '/features/dashboards/'], ['Gantt Charts', '/features/gantt-chart-view/'],
    ['Time Tracking', '/features/project-time-tracking/'], ['Automations', '/features/automations/'], ['Integrations', '/integrations/']
  ]},
  { title: 'Compare', items: [
    ['Compare', '/compare/'], ['vs Atlassian', '/compare/jira-vs-clickup/'], ['vs Microsoft Teams', '/compare/vs/microsoft-teams/'],
    ['vs Asana', '/compare/asana-vs-clickup/'], ['vs ServiceNow', '/compare/servicenow-vs-clickup/'],
    ['vs Monday', '/compare/monday-vs-clickup/'], ['vs Slack', '/compare/slack-vs-clickup/'],
    ['vs Smartsheet', '/compare/smartsheet-vs-clickup/'], ['vs Wrike', '/compare/wrike-vs-clickup/'],
    ['vs Salesforce', '/compare/salesforce-vs-clickup/'], ['vs Notion', '/compare/notion-vs-clickup/'],
    ['vs Airtable', '/compare/airtable-vs-clickup/'], ['Brain² vs ChatGPT', '/compare/chatgpt-vs-clickup/']
  ]},
  { title: 'Company', items: [
    ['About Us', '/about/'], ['Careers', '/careers/'], ['Customers', '/customers/'], ['Partners', '/partners/'],
    ['Affiliates', '/affiliates/'], ['Events', '/events/'], ['Reviews', '/reviews/'], ['Press', '/press/'],
    ['Brand', '/brand/'], ['Research', '/research/']
  ]},
  { title: 'Download', items: [
    ['iOS & Android', '/download/'], ['Mac & Windows', '/download/'], ['Brain MAX', '/brain/max/']
  ]},
  { title: 'Help', items: [
    ['Help Center', '/help/'], ['Contact Sales', '/contact-sales/'],
    ['Get a Demo', '/demo/'], ['Import', '/import/'], ['Templates', '/templates/'], ['Community', '/community/'],
    ['ClickUp University', '/university/'], ['Webinars', '/webinars/'], ['Blog', '/blog/'],
    ["What's New", '/releases/'], ['Developer API', '/developer/'],
    ['ClickUp MCP', '/docs/connect-an-ai-assistant-to-clickups-mcp-server/'],
    ['Status', '/status/']
  ]}
];

module.exports = {
  dropdowns: [
    { label: 'Intelligence', id: 'intelligence', columns: intelligence },
    { label: 'Product', id: 'product', columns: product },
    { label: 'Solutions', id: 'solutions', columns: solutions },
    { label: 'Learn', id: 'learn', columns: learn }
  ],
  footer
};
