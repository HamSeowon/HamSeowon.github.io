// ===== 카세트 갤러리에 들어갈 프로젝트 =====
// 카세트 하나 = 프로젝트 하나. 여기만 고치면 화면이 바뀜 (최대 7개 권장)
//   status: 'live'(사례 페이지 있음) 또는 'soon'(페이지 준비 중)
//   stage : 'wip'면 진행 중(In progress)으로 표시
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
    github: 'https://github.com/HamSeowon/semiconductor-event-study',
  },
  {
    status: 'live',
    short: 'Credit\nRisk\nAnalysis',
    name: 'Credit Risk Analysis',
    tools: ['SQL', 'Python', 'DuckDB'],
    line: 'Who defaults, when, and how much is lost, across 1.05 million US mortgages.',
    link: 'credit-risk-analysis.html',
    github: 'https://github.com/HamSeowon/Credit-Risk-Analysis',
  },
  {
    status: 'live',
    stage: 'wip',
    short: 'Automated\nCredit Risk\nMonitoring',
    name: 'Automated Credit Risk Monitoring',
    tools: ['Python', 'GitHub Actions'],
    line: 'Checking a mortgage default model every month and sending an alert when risk changes.',
    link: 'automated-credit-risk-monitoring.html',
    github: 'https://github.com/HamSeowon/Automated-Credit-Risk-Monitoring',
  },
  {
    status: 'live',
    short: 'Order\nAuto-\nmation',
    name: 'Order Automation for Retail',
    tools: ['Next.js', 'TypeScript', 'PostgreSQL'],
    line: 'A web app that turns chat orders into ready-to-upload Excel shipping labels.',
    link: 'order-automation.html',
    github: 'https://github.com/HamSeowon/order-automation',
  },
  {
    status: 'live',
    short: 'House\nPrice\nPrediction',
    name: 'House Price Prediction',
    tools: ['Python', 'scikit-learn'],
    line: 'Predicting Canadian house prices from about 45,000 real estate listings.',
    link: 'house-price-prediction.html',
    github: 'https://github.com/HamSeowon/Canada-Housing-Price-Predictions',
  },
  {
    status: 'live',
    stage: 'wip',
    short: 'Customer\nChurn\nPrediction',
    name: 'Customer Churn Prediction',
    tools: ['Python', 'scikit-learn'],
    line: 'Predicting which telecom customers are likely to leave, from 7,043 accounts.',
    link: 'customer-churn-prediction.html',
    github: 'https://github.com/HamSeowon/customer-churn-prediction',
  },
  { status: 'soon', name: 'minecraft woo hoo!' },
];
