// ===== 카세트 갤러리에 들어갈 프로젝트 =====
// 카세트 하나 = 프로젝트 하나. 여기만 고치면 화면이 바뀜 (최대 7개 권장)
//   status: 'live'(완성) 또는 'soon'(준비 중)
//   short : 카세트 제목 칸에 꽉 채워 넣을 짧은 제목 (\n에서 줄이 바뀜)
//   name  : 카세트 아래에 보일 전체 이름
window.PROJECTS = [
  {
    status: 'live',
    short: 'Semi\nEvent\nStudy',
    name: 'Semiconductor Event Study',
    date: 'Jul – Aug 2026',
    tools: ['Python', 'SQLite', 'Tableau'],
    line: 'Testing whether market events had a significant effect on excess returns for SK Hynix, Samsung, and Micron.',
    link: 'semiconductor-event-study.html',
    github: 'https://github.com/HamSeowon/semiconductor_event_study',
  },
  { status: 'soon', name: 'Automated Credit Risk Monitoring' },
  { status: 'soon', name: 'Order Automation for Retail' },
  { status: 'soon', name: 'Customer Churn Prediction' },
  { status: 'soon', name: 'minecraft woo hoo!' },
  { status: 'soon' },
  { status: 'soon' },
];
