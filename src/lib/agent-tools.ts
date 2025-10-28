// AI Agent Tool System - Realistic tool calling implementation
export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
  metadata?: Record<string, any>;
}

export interface Tool {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, {
      type: string;
      description: string;
      enum?: string[];
    }>;
    required: string[];
  };
  execute: (params: Record<string, any>) => Promise<ToolResult>;
}

// Simulated API responses for realistic demo
const mockApiData = {
  logs: {
    recent: [
      { timestamp: new Date().toISOString(), level: "ERROR", service: "payment-api", message: "Gateway timeout after 30s", count: 15 },
      { timestamp: new Date().toISOString(), level: "ERROR", service: "user-service", message: "Database connection failed", count: 8 },
      { timestamp: new Date().toISOString(), level: "WARN", service: "notification-service", message: "Queue backlog growing", count: 23 }
    ],
    patterns: [
      { pattern: "payment.*timeout", frequency: 0.34, services: ["payment-api", "checkout-service"] },
      { pattern: "database.*connection", frequency: 0.28, services: ["user-service", "order-service"] },
      { pattern: "memory.*allocation", frequency: 0.15, services: ["analytics-service"] }
    ]
  },
  slack: {
    channels: {
      "#incidents": [
        { user: "Sarah Chen", message: "Payment API is throwing 500s again", timestamp: "2 mins ago", reactions: ["🚨", "👀"] },
        { user: "Mike Johnson", message: "Database seems overloaded, response times spiking", timestamp: "5 mins ago", reactions: ["😰"] }
      ],
      "#engineering": [
        { user: "Alex Kim", message: "Investigating the connection pool exhaustion", timestamp: "10 mins ago", reactions: ["🔍"] },
        { user: "Lisa Wang", message: "Deployed hotfix for memory leak in analytics", timestamp: "1 hour ago", reactions: ["✅", "🎉"] }
      ]
    },
    search: (query: string) => [
      { message: `Found ${Math.floor(Math.random() * 20) + 5} messages containing "${query}"`, channel: "#incidents", relevance: 0.9 },
      { message: `Related discussion about ${query} in engineering channel`, channel: "#engineering", relevance: 0.7 }
    ]
  },
  linear: {
    issues: [
      { id: "ENG-1234", title: "Payment API timeout investigation", status: "In Progress", priority: "High", assignee: "Sarah Chen" },
      { id: "ENG-1235", title: "Database connection pool optimization", status: "To Do", priority: "Medium", assignee: "Mike Johnson" },
      { id: "ENG-1236", title: "Memory leak in analytics service", status: "Done", priority: "High", assignee: "Lisa Wang" }
    ],
    search: (query: string) => [
      { id: "ENG-1237", title: `Issue related to ${query}`, description: `Detailed investigation of ${query} problems`, status: "In Progress" }
    ]
  },
  metrics: {
    services: {
      "payment-api": { uptime: 0.987, errorRate: 0.034, avgResponseTime: 245 },
      "user-service": { uptime: 0.992, errorRate: 0.018, avgResponseTime: 156 },
      "notification-service": { uptime: 0.995, errorRate: 0.008, avgResponseTime: 89 }
    },
    alerts: [
      { service: "payment-api", metric: "error_rate", threshold: 0.02, current: 0.034, severity: "critical" },
      { service: "user-service", metric: "response_time", threshold: 200, current: 156, severity: "warning" }
    ]
  }
};

// Tool Implementations
export const tools: Tool[] = [
  {
    name: "query_logs",
    description: "Search and analyze application logs for errors, patterns, and specific events",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query for logs (service name, error message, etc.)" },
        level: { type: "string", description: "Log level to filter", enum: ["ERROR", "WARN", "INFO", "DEBUG"] },
        timeRange: { type: "string", description: "Time range for search", enum: ["1h", "6h", "24h", "7d"] },
        service: { type: "string", description: "Specific service to search logs for" }
      },
      required: ["query"]
    },
    execute: async (params) => {
      await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400)); // Realistic API delay
      
      const { query, level, timeRange = "24h", service } = params;
      
      let results = mockApiData.logs.recent;
      
      // Filter by level
      if (level) {
        results = results.filter(log => log.level === level);
      }
      
      // Filter by service
      if (service) {
        results = results.filter(log => log.service === service);
      }
      
      // Search in message
      if (query) {
        results = results.filter(log => 
          log.message.toLowerCase().includes(query.toLowerCase()) ||
          log.service.toLowerCase().includes(query.toLowerCase())
        );
      }
      
      return {
        success: true,
        data: {
          results,
          totalCount: results.reduce((sum, r) => sum + r.count, 0),
          timeRange,
          query,
          patterns: mockApiData.logs.patterns.filter(p => 
            query ? p.pattern.includes(query.toLowerCase()) : true
          )
        },
        metadata: { executionTime: "843ms", source: "elasticsearch" }
      };
    }
  },

  {
    name: "search_slack",
    description: "Search Slack messages and channels for discussions about incidents, errors, or specific topics",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query for Slack messages" },
        channel: { type: "string", description: "Specific channel to search", enum: ["#incidents", "#engineering", "#support", "#alerts"] },
        timeRange: { type: "string", description: "Time range for search", enum: ["1h", "6h", "24h", "7d"] }
      },
      required: ["query"]
    },
    execute: async (params) => {
      await new Promise(resolve => setTimeout(resolve, 600 + Math.random() * 300));
      
      const { query, channel, timeRange = "24h" } = params;
      
      if (channel && mockApiData.slack.channels[channel]) {
        return {
          success: true,
          data: {
            messages: mockApiData.slack.channels[channel],
            channel,
            query,
            timeRange
          },
          metadata: { source: "slack_api", channel }
        };
      }
      
      return {
        success: true,
        data: {
          searchResults: mockApiData.slack.search(query),
          query,
          timeRange,
          totalChannels: 4
        },
        metadata: { source: "slack_api", searchType: "global" }
      };
    }
  },

  {
    name: "query_linear",
    description: "Search Linear issues and tickets for bugs, features, and incident tracking",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query for Linear issues" },
        status: { type: "string", description: "Issue status", enum: ["Backlog", "To Do", "In Progress", "In Review", "Done"] },
        priority: { type: "string", description: "Issue priority", enum: ["Low", "Medium", "High", "Urgent"] },
        assignee: { type: "string", description: "Assigned team member" }
      },
      required: ["query"]
    },
    execute: async (params) => {
      await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 200));
      
      const { query, status, priority, assignee } = params;
      
      let results = mockApiData.linear.issues;
      
      // Filter by status
      if (status) {
        results = results.filter(issue => issue.status === status);
      }
      
      // Filter by priority
      if (priority) {
        results = results.filter(issue => issue.priority === priority);
      }
      
      // Filter by assignee
      if (assignee) {
        results = results.filter(issue => issue.assignee.toLowerCase().includes(assignee.toLowerCase()));
      }
      
      // Search in title
      if (query) {
        results = results.filter(issue => 
          issue.title.toLowerCase().includes(query.toLowerCase())
        );
      }
      
      return {
        success: true,
        data: {
          issues: results,
          query,
          totalFound: results.length,
          additionalResults: mockApiData.linear.search(query)
        },
        metadata: { source: "linear_api", workspace: "engineering" }
      };
    }
  },

  {
    name: "get_service_metrics",
    description: "Retrieve real-time metrics and health status for services",
    parameters: {
      type: "object",
      properties: {
        service: { type: "string", description: "Service name to get metrics for" },
        metric: { type: "string", description: "Specific metric", enum: ["uptime", "errorRate", "responseTime", "throughput"] },
        timeRange: { type: "string", description: "Time range for metrics", enum: ["1h", "6h", "24h", "7d"] }
      },
      required: []
    },
    execute: async (params) => {
      await new Promise(resolve => setTimeout(resolve, 400 + Math.random() * 200));
      
      const { service, metric, timeRange = "1h" } = params;
      
      if (service && mockApiData.metrics.services[service]) {
        return {
          success: true,
          data: {
            service,
            metrics: mockApiData.metrics.services[service],
            timeRange,
            alerts: mockApiData.metrics.alerts.filter(a => a.service === service)
          },
          metadata: { source: "prometheus", lastUpdated: new Date().toISOString() }
        };
      }
      
      return {
        success: true,
        data: {
          allServices: mockApiData.metrics.services,
          activeAlerts: mockApiData.metrics.alerts,
          timeRange,
          healthScore: 0.91
        },
        metadata: { source: "prometheus", servicesCount: Object.keys(mockApiData.metrics.services).length }
      };
    }
  },

  {
    name: "analyze_error_pattern",
    description: "Analyze error patterns and correlations across different data sources",
    parameters: {
      type: "object",
      properties: {
        pattern: { type: "string", description: "Error pattern or keyword to analyze" },
        timeRange: { type: "string", description: "Time range for analysis", enum: ["1h", "6h", "24h", "7d"] },
        includeCorrelations: { type: "boolean", description: "Include cross-platform correlations" }
      },
      required: ["pattern"]
    },
    execute: async (params) => {
      await new Promise(resolve => setTimeout(resolve, 1200 + Math.random() * 800)); // Longer for analysis
      
      const { pattern, timeRange = "24h", includeCorrelations = true } = params;
      
      const logMatches = mockApiData.logs.patterns.filter(p => 
        p.pattern.includes(pattern.toLowerCase())
      );
      
      const slackMatches = mockApiData.slack.search(pattern);
      const linearMatches = mockApiData.linear.search(pattern);
      
      return {
        success: true,
        data: {
          pattern,
          logAnalysis: {
            matchingPatterns: logMatches,
            frequency: logMatches.reduce((sum, p) => sum + p.frequency, 0),
            affectedServices: logMatches.flatMap(p => p.services)
          },
          correlations: includeCorrelations ? {
            slack: slackMatches,
            linear: linearMatches,
            crossPlatformScore: Math.random() * 0.5 + 0.5
          } : null,
          recommendations: [
            `Investigate ${pattern} pattern in top affected services`,
            `Review related Linear tickets for solutions`,
            `Monitor Slack channels for user impact reports`
          ]
        },
        metadata: { 
          source: "ml_analysis", 
          confidence: 0.87, 
          executionTime: "1.2s" 
        }
      };
    }
  },

  {
    name: "create_incident_report",
    description: "Create a structured incident report based on analysis findings",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string", description: "Incident title" },
        severity: { type: "string", description: "Incident severity", enum: ["Low", "Medium", "High", "Critical"] },
        affectedServices: { type: "string", description: "Comma-separated list of affected services" },
        rootCause: { type: "string", description: "Identified root cause" }
      },
      required: ["title", "severity"]
    },
    execute: async (params) => {
      await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 200));
      
      const { title, severity, affectedServices, rootCause } = params;
      
      const incidentId = `INC-${Date.now().toString().slice(-6)}`;
      
      return {
        success: true,
        data: {
          incidentId,
          title,
          severity,
          affectedServices: affectedServices?.split(',').map(s => s.trim()),
          rootCause,
          status: "Created",
          createdAt: new Date().toISOString(),
          assignedTo: "On-call Engineer",
          estimatedResolution: severity === "Critical" ? "1 hour" : severity === "High" ? "4 hours" : "24 hours"
        },
        metadata: { source: "incident_management", notified: ["#incidents", "on-call"] }
      };
    }
  }
];

export function getToolByName(name: string): Tool | undefined {
  return tools.find(tool => tool.name === name);
}

export function getAvailableTools(): { name: string; description: string }[] {
  return tools.map(tool => ({ name: tool.name, description: tool.description }));
}
