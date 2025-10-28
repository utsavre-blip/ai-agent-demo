interface LogEntry {
  id: string;
  timestamp: Date;
  level: "ERROR" | "WARN" | "INFO" | "DEBUG";
  service: string;
  message: string;
  metadata: Record<string, any>;
  userId?: string;
  requestId?: string;
  stackTrace?: string;
}

interface SlackMessage {
  id: string;
  timestamp: Date;
  user: string;
  channel: string;
  message: string;
  thread?: boolean;
  reactions?: string[];
  mentions?: string[];
}

interface LinearIssue {
  id: string;
  title: string;
  description: string;
  status: "Backlog" | "To Do" | "In Progress" | "In Review" | "Done" | "Cancelled";
  priority: "Low" | "Medium" | "High" | "Urgent";
  assignee: string;
  creator: string;
  createdAt: Date;
  updatedAt: Date;
  labels: string[];
  comments: Array<{
    user: string;
    content: string;
    timestamp: Date;
  }>;
}

export interface DemoData {
  logs: LogEntry[];
  slackMessages: SlackMessage[];
  linearIssues: LinearIssue[];
}

const services = [
  "payment-api", "user-service", "notification-service", "auth-service", 
  "order-service", "inventory-service", "analytics-service", "cdn-proxy"
];

const users = [
  "Sarah Chen", "Mike Johnson", "Alex Kim", "Lisa Wang", "David Park", 
  "Emma Davis", "James Wilson", "Maria Garcia", "Ryan Thompson", "Ashley Brown"
];

const channels = [
  "#incidents", "#engineering", "#support", "#alerts", "#general", 
  "#product", "#ops", "#security", "#data"
];

const errorMessages = [
  "Database connection timeout",
  "Payment gateway returned 500",
  "Memory allocation failed",
  "Redis connection lost",
  "Invalid authentication token",
  "Rate limit exceeded",
  "External API unreachable",
  "Disk space critically low",
  "SSL certificate expired",
  "Queue processing failed"
];

const warningMessages = [
  "High memory usage detected",
  "Response time above threshold",
  "Connection pool nearly exhausted",
  "Cache miss rate elevated",
  "Queue backlog growing",
  "Disk usage at 80%",
  "CPU utilization high",
  "Network latency increased",
  "Failed login attempts spike",
  "Deprecated API usage detected"
];

const infoMessages = [
  "User successfully authenticated",
  "Payment processed successfully",
  "Cache refreshed",
  "Database backup completed",
  "Service health check passed",
  "Configuration updated",
  "Metrics report generated",
  "Scheduled task completed",
  "User session created",
  "API request processed"
];

// Realistic error patterns to simulate recurring issues
const errorPatterns = [
  {
    type: "payment_api_timeout",
    frequency: 0.15, // 15% of errors
    services: ["payment-api"],
    messages: [
      "Payment gateway timeout after 30s",
      "Stripe API connection timeout",
      "Payment processing failed - timeout",
      "Gateway response timeout exceeded"
    ],
    stackTraces: [
      "TimeoutError: Request timeout\n  at PaymentService.processPayment (/app/services/payment.js:45)\n  at async PaymentController.handle (/app/controllers/payment.js:23)",
      "AxiosError: timeout of 30000ms exceeded\n  at PaymentGateway.request (/app/gateways/stripe.js:78)\n  at PaymentService.charge (/app/services/payment.js:156)"
    ]
  },
  {
    type: "database_connection",
    frequency: 0.12,
    services: ["user-service", "order-service", "inventory-service"],
    messages: [
      "Database connection pool exhausted",
      "PostgreSQL connection failed",
      "Connection timeout to database",
      "Too many database connections"
    ],
    stackTraces: [
      "Error: Connection timeout\n  at Pool.connect (/app/db/pool.js:34)\n  at UserRepository.findById (/app/repositories/user.js:67)",
      "PostgresError: too many connections for role\n  at Connection.parseE (/node_modules/pg/lib/connection.js:673)"
    ]
  },
  {
    type: "memory_leak",
    frequency: 0.08,
    services: ["analytics-service", "notification-service"],
    messages: [
      "Out of memory error",
      "JavaScript heap out of memory",
      "Memory allocation failed",
      "Process killed due to memory limit"
    ],
    stackTraces: [
      "RangeError: Maximum call stack size exceeded\n  at AnalyticsProcessor.processEvent (/app/processors/analytics.js:123)",
      "Error: JavaScript heap out of memory\n  at NotificationQueue.process (/app/queues/notification.js:234)"
    ]
  }
];

function generateLogEntry(index: number, baseTime: Date): LogEntry {
  const timestamp = new Date(baseTime.getTime() - (Math.random() * 7 * 24 * 60 * 60 * 1000)); // Last 7 days
  const service = services[Math.floor(Math.random() * services.length)];
  
  // Determine log level with realistic distribution
  let level: LogEntry["level"];
  let message: string;
  let stackTrace: string | undefined;
  
  const rand = Math.random();
  if (rand < 0.05) { // 5% errors
    level = "ERROR";
    
    // Check if this should be part of a pattern
    const patternRand = Math.random();
    let selectedPattern: typeof errorPatterns[0] | null = null;
    let cumulativeFreq = 0;
    
    for (const pattern of errorPatterns) {
      cumulativeFreq += pattern.frequency;
      if (patternRand < cumulativeFreq && pattern.services.includes(service)) {
        selectedPattern = pattern;
        break;
      }
    }
    
    if (selectedPattern) {
      message = selectedPattern.messages[Math.floor(Math.random() * selectedPattern.messages.length)];
      if (selectedPattern.stackTraces && Math.random() < 0.7) { // 70% chance of stack trace
        stackTrace = selectedPattern.stackTraces[Math.floor(Math.random() * selectedPattern.stackTraces.length)];
      }
    } else {
      message = errorMessages[Math.floor(Math.random() * errorMessages.length)];
      if (Math.random() < 0.6) { // 60% chance of stack trace for other errors
        stackTrace = `Error: ${message}\n  at Service.method (/app/services/${service}.js:${Math.floor(Math.random() * 200) + 1})`;
      }
    }
  } else if (rand < 0.15) { // 10% warnings
    level = "WARN";
    message = warningMessages[Math.floor(Math.random() * warningMessages.length)];
  } else { // 85% info and debug
    level = Math.random() < 0.7 ? "INFO" : "DEBUG";
    message = infoMessages[Math.floor(Math.random() * infoMessages.length)];
  }

  const userId = Math.random() < 0.3 ? `user_${Math.floor(Math.random() * 10000)}` : undefined;
  const requestId = Math.random() < 0.8 ? `req_${Math.random().toString(36).substr(2, 9)}` : undefined;

  return {
    id: `log_${index}`,
    timestamp,
    level,
    service,
    message,
    metadata: {
      environment: "production",
      version: "1.2.3",
      host: `app-${Math.floor(Math.random() * 5) + 1}`,
      ...(userId && { userId }),
      ...(requestId && { requestId }),
      ...(level === "ERROR" && { errorCode: Math.floor(Math.random() * 1000) + 5000 })
    },
    userId,
    requestId,
    stackTrace
  };
}

function generateSlackMessage(index: number, baseTime: Date): SlackMessage {
  const timestamp = new Date(baseTime.getTime() - (Math.random() * 7 * 24 * 60 * 60 * 1000));
  const user = users[Math.floor(Math.random() * users.length)];
  const channel = channels[Math.floor(Math.random() * channels.length)];
  
  // Generate contextual messages based on channel
  let message: string;
  const rand = Math.random();
  
  if (channel === "#incidents" || channel === "#alerts") {
    const incidentMessages = [
      "🚨 Payment API is returning 500 errors",
      "Database connection issues detected",
      "High error rate in user authentication",
      "CDN performance degraded",
      "Memory usage spiking on app servers",
      "Queue processing lag detected",
      "SSL certificate expiring soon",
      "Disk space running low on prod servers",
      "External API dependency down",
      "Rate limiting triggered"
    ];
    message = incidentMessages[Math.floor(Math.random() * incidentMessages.length)];
  } else if (channel === "#support") {
    const supportMessages = [
      "Users reporting login failures",
      "Payment processing complaints increasing",
      "App performance issues reported",
      "Customer experiencing checkout errors",
      "Mobile app crash reports",
      "Email notifications not being sent",
      "Search functionality not working",
      "File upload failures reported",
      "Dashboard loading slowly",
      "Integration issues with third-party tools"
    ];
    message = supportMessages[Math.floor(Math.random() * supportMessages.length)];
  } else if (channel === "#engineering") {
    const engMessages = [
      "Deploying hotfix for payment API",
      "Database migration completed",
      "Performance optimization merged",
      "Code review needed for error handling",
      "Investigating memory leak in analytics service",
      "Scaling up infrastructure",
      "Monitoring dashboard updated",
      "New feature branch created",
      "CI/CD pipeline optimization",
      "Security patch applied"
    ];
    message = engMessages[Math.floor(Math.random() * engMessages.length)];
  } else {
    const generalMessages = [
      "Weekly metrics look good",
      "Team standup in 5 minutes",
      "Coffee machine is fixed! ☕",
      "New team member starting Monday",
      "Planning session scheduled",
      "Documentation updated",
      "Lunch and learn tomorrow",
      "Office maintenance scheduled",
      "Conference tickets available",
      "Quarterly review next week"
    ];
    message = generalMessages[Math.floor(Math.random() * generalMessages.length)];
  }

  const reactions = Math.random() < 0.3 ? ["👍", "❤️", "😅", "🔥", "👀"].slice(0, Math.floor(Math.random() * 3) + 1) : [];
  const mentions = Math.random() < 0.2 ? [users[Math.floor(Math.random() * users.length)]] : [];

  return {
    id: `slack_${index}`,
    timestamp,
    user,
    channel,
    message,
    thread: Math.random() < 0.15,
    reactions,
    mentions
  };
}

function generateLinearIssue(index: number, baseTime: Date): LinearIssue {
  const createdAt = new Date(baseTime.getTime() - (Math.random() * 30 * 24 * 60 * 60 * 1000)); // Last 30 days
  const updatedAt = new Date(createdAt.getTime() + (Math.random() * 7 * 24 * 60 * 60 * 1000)); // Updated within 7 days
  
  const assignee = users[Math.floor(Math.random() * users.length)];
  const creator = users[Math.floor(Math.random() * users.length)];
  
  const priorities: LinearIssue["priority"][] = ["Low", "Medium", "High", "Urgent"];
  const statuses: LinearIssue["status"][] = ["Backlog", "To Do", "In Progress", "In Review", "Done", "Cancelled"];
  
  const priority = priorities[Math.floor(Math.random() * priorities.length)];
  const status = statuses[Math.floor(Math.random() * statuses.length)];

  const issueTitles = [
    "Fix payment API timeout errors",
    "Optimize database query performance",
    "Implement error retry mechanism",
    "Add monitoring for memory usage",
    "Improve authentication error handling",
    "Fix CDN cache invalidation",
    "Resolve queue processing bottleneck",
    "Update SSL certificate management",
    "Enhance logging for debugging",
    "Fix race condition in user service",
    "Implement circuit breaker pattern",
    "Add health check endpoints",
    "Fix memory leak in analytics",
    "Improve error messaging UX",
    "Optimize image processing pipeline",
    "Fix notification delivery issues",
    "Implement rate limiting",
    "Add API versioning",
    "Fix data synchronization bug",
    "Improve search functionality"
  ];

  const title = issueTitles[Math.floor(Math.random() * issueTitles.length)];
  
  const descriptions = [
    "Users are experiencing intermittent failures when processing payments. Investigation shows timeout errors from the payment gateway.",
    "Database queries are taking longer than expected, causing performance issues across the application.",
    "Need to implement automatic retry logic for failed operations to improve system resilience.",
    "Memory usage is growing over time and needs monitoring to prevent out-of-memory errors.",
    "Authentication errors are not providing clear feedback to users, making debugging difficult.",
    "CDN cache is not invalidating properly, leading to stale content being served to users.",
    "Queue processing is backing up during peak hours, causing delays in background tasks.",
    "SSL certificates need better management to prevent unexpected expiration issues.",
    "Current logging lacks sufficient detail for effective debugging of production issues.",
    "Race condition detected in user service causing data inconsistency issues."
  ];

  const description = descriptions[Math.floor(Math.random() * descriptions.length)];

  const labelOptions = ["bug", "enhancement", "performance", "security", "monitoring", "api", "database", "frontend", "backend", "urgent"];
  const labels = labelOptions.slice(0, Math.floor(Math.random() * 3) + 1);

  const comments = Array.from({ length: Math.floor(Math.random() * 5) }, (_, i) => ({
    user: users[Math.floor(Math.random() * users.length)],
    content: [
      "Looking into this issue now",
      "Found the root cause - investigating fix",
      "Testing potential solution",
      "This is related to the recent deployment",
      "Need more information about reproduction steps",
      "Fix is ready for review",
      "Deployed to staging for testing",
      "Issue has been resolved"
    ][Math.floor(Math.random() * 8)],
    timestamp: new Date(createdAt.getTime() + (i + 1) * 24 * 60 * 60 * 1000)
  }));

  return {
    id: `ENG-${1000 + index}`,
    title,
    description,
    status,
    priority,
    assignee,
    creator,
    createdAt,
    updatedAt,
    labels,
    comments
  };
}

export function generateDemoData(): DemoData {
  const baseTime = new Date();
  
  // Generate 2000+ logs with realistic patterns
  const logs = Array.from({ length: 2000 }, (_, i) => generateLogEntry(i, baseTime));
  
  // Generate 300 Slack messages
  const slackMessages = Array.from({ length: 300 }, (_, i) => generateSlackMessage(i, baseTime));
  
  // Generate 50 Linear issues
  const linearIssues = Array.from({ length: 50 }, (_, i) => generateLinearIssue(i, baseTime));

  return {
    logs,
    slackMessages,
    linearIssues
  };
}

// Helper functions for data analysis
export function getErrorPatterns(logs: LogEntry[]) {
  const errorLogs = logs.filter(log => log.level === "ERROR");
  const patterns = new Map<string, number>();
  
  errorLogs.forEach(log => {
    // Simple pattern detection based on message similarity
    const normalizedMessage = log.message.toLowerCase().replace(/\d+/g, "X");
    patterns.set(normalizedMessage, (patterns.get(normalizedMessage) || 0) + 1);
  });
  
  return Array.from(patterns.entries())
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([pattern, count]) => ({ pattern, count }));
}

export function getServiceHealth(logs: LogEntry[]) {
  const serviceStats = new Map<string, { total: number; errors: number; warnings: number }>();
  
  logs.forEach(log => {
    const stats = serviceStats.get(log.service) || { total: 0, errors: 0, warnings: 0 };
    stats.total++;
    if (log.level === "ERROR") stats.errors++;
    if (log.level === "WARN") stats.warnings++;
    serviceStats.set(log.service, stats);
  });
  
  return Array.from(serviceStats.entries()).map(([service, stats]) => ({
    service,
    healthScore: Math.max(0, 100 - (stats.errors * 10 + stats.warnings * 2)),
    ...stats
  }));
}

export function correlateIssues(logs: LogEntry[], slackMessages: SlackMessage[], linearIssues: LinearIssue[]) {
  // Simple correlation based on keywords and timing
  const correlations = [];
  
  const keywords = ["payment", "database", "memory", "timeout", "api", "connection"];
  
  keywords.forEach(keyword => {
    const relatedLogs = logs.filter(log => 
      log.message.toLowerCase().includes(keyword) && log.level === "ERROR"
    ).length;
    
    const relatedSlack = slackMessages.filter(msg => 
      msg.message.toLowerCase().includes(keyword)
    ).length;
    
    const relatedLinear = linearIssues.filter(issue => 
      issue.title.toLowerCase().includes(keyword) || 
      issue.description.toLowerCase().includes(keyword)
    ).length;
    
    if (relatedLogs > 0 || relatedSlack > 0 || relatedLinear > 0) {
      correlations.push({
        keyword,
        logs: relatedLogs,
        slack: relatedSlack,
        linear: relatedLinear,
        totalMentions: relatedLogs + relatedSlack + relatedLinear
      });
    }
  });
  
  return correlations.sort((a, b) => b.totalMentions - a.totalMentions);
}
