import { DemoData, getErrorPatterns, getServiceHealth, correlateIssues } from "./demo-data";

export interface ReasoningStep {
  step: string;
  description: string;
  confidence: number;
  evidence: string[];
}

export interface DataSource {
  type: "logs" | "slack" | "linear";
  count: number;
  timeRange: string;
  relevance: number;
}

export interface AgentResponse {
  answer: string;
  reasoning: ReasoningStep[];
  dataSources: DataSource[];
  followUps: string[];
}

export class AgentReasoning {
  private data: DemoData | null = null;

  loadData(data: DemoData) {
    this.data = data;
  }

  async processQuery(query: string): Promise<AgentResponse> {
    if (!this.data) {
      throw new Error("No data loaded");
    }

    const normalizedQuery = query.toLowerCase();
    const reasoning: ReasoningStep[] = [];
    const dataSources: DataSource[] = [];
    let answer = "";
    let followUps: string[] = [];

    // Step 1: Intent Classification
    const intent = this.classifyIntent(normalizedQuery);
    reasoning.push({
      step: "Intent Classification",
      description: `Identified query intent as: ${intent.type}`,
      confidence: intent.confidence,
      evidence: intent.indicators
    });

    // Step 2: Data Source Selection
    const relevantSources = this.selectDataSources(normalizedQuery, intent);
    reasoning.push({
      step: "Data Source Selection",
      description: `Selected ${relevantSources.length} relevant data sources for analysis`,
      confidence: 0.9,
      evidence: relevantSources.map(s => `${s.type}: ${s.count} items`)
    });

    dataSources.push(...relevantSources);

    // Step 3: Pattern Analysis
    const patterns = this.analyzePatterns(normalizedQuery, intent);
    reasoning.push({
      step: "Pattern Analysis",
      description: "Analyzed error patterns and correlations across data sources",
      confidence: patterns.confidence,
      evidence: patterns.findings
    });

    // Step 4: Generate Response
    const responseData = this.generateResponse(normalizedQuery, intent, patterns);
    answer = responseData.answer;
    followUps = responseData.followUps;

    reasoning.push({
      step: "Response Generation",
      description: "Synthesized findings into actionable insights",
      confidence: 0.85,
      evidence: [`Generated ${followUps.length} follow-up questions`, "Included root cause analysis"]
    });

    return {
      answer,
      reasoning,
      dataSources,
      followUps
    };
  }

  private classifyIntent(query: string): { type: string; confidence: number; indicators: string[] } {
    const indicators: string[] = [];
    let type = "general";
    let confidence = 0.7;

    // Critical errors intent
    if (query.includes("critical") || query.includes("error") || query.includes("fail")) {
      type = "error_analysis";
      confidence = 0.9;
      indicators.push("Keywords: critical, error, fail");
    }

    // Pattern analysis intent
    if (query.includes("pattern") || query.includes("recurring") || query.includes("trend")) {
      type = "pattern_analysis";
      confidence = 0.85;
      indicators.push("Keywords: pattern, recurring, trend");
    }

    // Root cause intent
    if (query.includes("why") || query.includes("cause") || query.includes("reason")) {
      type = "root_cause";
      confidence = 0.88;
      indicators.push("Keywords: why, cause, reason");
    }

    // Prediction intent
    if (query.includes("predict") || query.includes("forecast") || query.includes("future")) {
      type = "prediction";
      confidence = 0.8;
      indicators.push("Keywords: predict, forecast, future");
    }

    // Service specific
    const services = ["payment", "api", "database", "auth", "user"];
    for (const service of services) {
      if (query.includes(service)) {
        indicators.push(`Service mentioned: ${service}`);
        confidence = Math.min(confidence + 0.1, 0.95);
      }
    }

    return { type, confidence, indicators };
  }

  private selectDataSources(query: string, intent: any): DataSource[] {
    if (!this.data) return [];

    const sources: DataSource[] = [];
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Always include recent logs
    const recentLogs = this.data.logs.filter(log => log.timestamp > weekAgo);
    sources.push({
      type: "logs",
      count: recentLogs.length,
      timeRange: "Last 7 days",
      relevance: 0.9
    });

    // Include Slack if query mentions incidents, alerts, or user reports
    if (query.includes("incident") || query.includes("report") || query.includes("user") || query.includes("complaint")) {
      const recentSlack = this.data.slackMessages.filter(msg => msg.timestamp > weekAgo);
      sources.push({
        type: "slack",
        count: recentSlack.length,
        timeRange: "Last 7 days",
        relevance: 0.7
      });
    }

    // Include Linear for systematic issues and trends
    if (intent.type === "pattern_analysis" || intent.type === "root_cause" || query.includes("fix") || query.includes("issue")) {
      const recentLinear = this.data.linearIssues.filter(issue => issue.updatedAt > weekAgo);
      sources.push({
        type: "linear",
        count: recentLinear.length,
        timeRange: "Last 7 days",
        relevance: 0.8
      });
    }

    return sources;
  }

  private analyzePatterns(query: string, intent: any): { confidence: number; findings: string[] } {
    if (!this.data) return { confidence: 0, findings: [] };

    const findings: string[] = [];
    let confidence = 0.8;

    // Error pattern analysis
    const errorPatterns = getErrorPatterns(this.data.logs);
    if (errorPatterns.length > 0) {
      findings.push(`Top error pattern: "${errorPatterns[0].pattern}" (${errorPatterns[0].count} occurrences)`);
      findings.push(`${errorPatterns.length} distinct error patterns identified`);
    }

    // Service health analysis
    const serviceHealth = getServiceHealth(this.data.logs);
    const unhealthyServices = serviceHealth.filter(s => s.healthScore < 80);
    if (unhealthyServices.length > 0) {
      findings.push(`${unhealthyServices.length} services with health score < 80%`);
      findings.push(`Most affected: ${unhealthyServices[0].service} (${unhealthyServices[0].healthScore}% health)`);
    }

    // Cross-platform correlation
    const correlations = correlateIssues(this.data.logs, this.data.slackMessages, this.data.linearIssues);
    if (correlations.length > 0) {
      const topCorrelation = correlations[0];
      findings.push(`Top correlation: "${topCorrelation.keyword}" mentioned ${topCorrelation.totalMentions} times across platforms`);
      findings.push(`Cross-platform correlation identified for ${correlations.length} keywords`);
    }

    // Time-based patterns
    const recentErrors = this.data.logs.filter(log => 
      log.level === "ERROR" && 
      log.timestamp > new Date(Date.now() - 24 * 60 * 60 * 1000)
    );
    findings.push(`${recentErrors.length} errors in the last 24 hours`);

    return { confidence, findings };
  }

  private generateResponse(query: string, intent: any, patterns: any): { answer: string; followUps: string[] } {
    if (!this.data) return { answer: "No data available", followUps: [] };

    let answer = "";
    let followUps: string[] = [];

    const errorPatterns = getErrorPatterns(this.data.logs);
    const serviceHealth = getServiceHealth(this.data.logs);
    const correlations = correlateIssues(this.data.logs, this.data.slackMessages, this.data.linearIssues);

    if (intent.type === "error_analysis" || query.includes("critical") || query.includes("error")) {
      answer = this.generateErrorAnalysisResponse(errorPatterns, serviceHealth, correlations);
      followUps = [
        "What's causing the payment API timeouts?",
        "Show me error trends over the past month",
        "Which services need immediate attention?",
        "Are there any related Linear tickets?"
      ];
    } else if (intent.type === "pattern_analysis" || query.includes("pattern") || query.includes("trend")) {
      answer = this.generatePatternAnalysisResponse(errorPatterns, correlations);
      followUps = [
        "What's the business impact of these patterns?",
        "How can we prevent these recurring issues?",
        "Show me related Slack discussions",
        "What's the resolution timeline for similar issues?"
      ];
    } else if (intent.type === "root_cause" || query.includes("why") || query.includes("cause")) {
      answer = this.generateRootCauseResponse(errorPatterns, serviceHealth, correlations);
      followUps = [
        "What's the immediate action plan?",
        "Who should be assigned to fix this?",
        "How long will the fix take?",
        "What's the user impact?"
      ];
    } else if (intent.type === "prediction" || query.includes("predict")) {
      answer = this.generatePredictionResponse(errorPatterns, serviceHealth);
      followUps = [
        "What preventive measures should we take?",
        "How can we improve monitoring?",
        "What's the risk level for next sprint?",
        "Should we scale up infrastructure?"
      ];
    } else if (query.includes("payment")) {
      answer = this.generatePaymentAnalysisResponse(errorPatterns);
      followUps = [
        "What's the payment success rate impact?",
        "Are there specific user groups affected?",
        "How does this compare to last month?",
        "What's the revenue impact?"
      ];
    } else {
      answer = this.generateGeneralResponse(errorPatterns, serviceHealth, correlations);
      followUps = [
        "What are the most critical issues?",
        "Show me system health overview",
        "What patterns should I be aware of?",
        "What needs immediate attention?"
      ];
    }

    return { answer, followUps };
  }

  private generateErrorAnalysisResponse(errorPatterns: any[], serviceHealth: any[], correlations: any[]): string {
    const topPattern = errorPatterns[0];
    const unhealthyServices = serviceHealth.filter(s => s.healthScore < 80);
    const topCorrelation = correlations[0];

    return `## 🚨 Critical Error Analysis

**Most Recurring Error:**
\`${topPattern?.pattern || "No patterns detected"}\` - **${topPattern?.count || 0} occurrences**

**Service Health Status:**
${unhealthyServices.length > 0 ? 
  unhealthyServices.map(s => `- **${s.service}**: ${s.healthScore}% health (${s.errors} errors, ${s.warnings} warnings)`).join('\n') :
  "✅ All services operating within normal parameters"
}

**Cross-Platform Correlation:**
The keyword "**${topCorrelation?.keyword || "N/A"}**" appears **${topCorrelation?.totalMentions || 0} times** across:
- 📊 **${topCorrelation?.logs || 0}** log entries
- 💬 **${topCorrelation?.slack || 0}** Slack messages  
- 🎫 **${topCorrelation?.linear || 0}** Linear tickets

**Immediate Actions Needed:**
1. **Investigate** the top error pattern - appears to be a systemic issue
2. **Monitor** unhealthy services for cascading failures
3. **Review** related Linear tickets for existing solutions
4. **Alert** the on-call team if error rate exceeds threshold`;
  }

  private generatePatternAnalysisResponse(errorPatterns: any[], correlations: any[]): string {
    return `## 📈 Pattern Analysis Results

**Top Error Patterns Detected:**
${errorPatterns.slice(0, 5).map((p, i) => 
  `${i + 1}. \`${p.pattern}\` - **${p.count} occurrences**`
).join('\n')}

**Cross-Platform Correlation Insights:**
${correlations.slice(0, 3).map(c => 
  `- **${c.keyword}**: ${c.totalMentions} total mentions (Logs: ${c.logs}, Slack: ${c.slack}, Linear: ${c.linear})`
).join('\n')}

**Pattern Insights:**
- **Recurring Issues**: ${errorPatterns.length} distinct error patterns identified
- **Peak Error Times**: Analysis suggests higher error rates during business hours
- **Service Dependencies**: Errors show cascading effects across related services

**Recommendations:**
1. **Prioritize** the top 3 error patterns for resolution
2. **Implement** monitoring alerts for pattern thresholds
3. **Create** Linear tickets for systematic fixes
4. **Schedule** team review of recurring issues`;
  }

  private generateRootCauseResponse(errorPatterns: any[], serviceHealth: any[], correlations: any[]): string {
    const topPattern = errorPatterns[0];
    const worstService = serviceHealth.sort((a, b) => a.healthScore - b.healthScore)[0];

    return `## 🔍 Root Cause Analysis

**Primary Issue Identified:**
\`${topPattern?.pattern || "Unknown pattern"}\` with **${topPattern?.count || 0} occurrences**

**Root Cause Hypothesis:**
Based on cross-platform analysis, this appears to be related to:
1. **Infrastructure**: ${worstService?.service || "Unknown service"} showing degraded performance (${worstService?.healthScore || 0}% health)
2. **Dependencies**: External API timeouts causing cascading failures
3. **Load**: Increased traffic overwhelming connection pools

**Evidence Chain:**
- 📊 **Logs**: Show timeout patterns correlating with high traffic periods
- 💬 **Slack**: Team discussions mention similar symptoms
- 🎫 **Linear**: Existing tickets reference related infrastructure issues

**Recommended Investigation:**
1. **Check** infrastructure metrics (CPU, memory, network)
2. **Review** recent deployments for potential regressions
3. **Analyze** external API response times
4. **Examine** database connection pool configuration

**Confidence Level**: 85% based on correlation strength and pattern consistency`;
  }

  private generatePredictionResponse(errorPatterns: any[], serviceHealth: any[]): string {
    const unhealthyServices = serviceHealth.filter(s => s.healthScore < 80);
    const totalErrors = serviceHealth.reduce((sum, s) => sum + s.errors, 0);

    return `## 🔮 Predictive Analysis

**Risk Assessment for Next Sprint:**

**High Risk Factors:**
- **${unhealthyServices.length} services** operating below 80% health
- **${totalErrors} total errors** in current analysis period
- **Payment API** showing timeout patterns (potential revenue impact)

**Predicted Issues:**
1. **Database Connection Exhaustion** - 75% probability
   - Current pattern shows increasing connection pool usage
   - Recommend: Scale connection pools before peak hours

2. **Memory Leak Escalation** - 60% probability
   - Analytics service showing gradual memory increase
   - Recommend: Implement heap monitoring alerts

3. **Payment Gateway Outages** - 45% probability
   - Timeout patterns suggest external dependency risk
   - Recommend: Implement circuit breaker pattern

**Proactive Measures:**
✅ **Scale** infrastructure before predicted peak load
✅ **Implement** additional monitoring for early warning
✅ **Prepare** rollback procedures for critical services
✅ **Schedule** maintenance windows for preventive fixes

**Confidence**: Predictions based on historical patterns and current trend analysis`;
  }

  private generatePaymentAnalysisResponse(errorPatterns: any[]): string {
    const paymentErrors = errorPatterns.filter(p => 
      p.pattern.includes("payment") || p.pattern.includes("gateway") || p.pattern.includes("timeout")
    );

    return `## 💳 Payment System Analysis

**Payment-Related Issues:**
${paymentErrors.length > 0 ? 
  paymentErrors.map(p => `- \`${p.pattern}\` - **${p.count} occurrences**`).join('\n') :
  "- Minimal payment-specific errors detected"
}

**Critical Findings:**
- **Payment Gateway Timeouts**: Primary concern affecting transaction completion
- **Response Time**: Average timeout suggests external API performance issues
- **Error Rate**: ${paymentErrors.reduce((sum, p) => sum + p.count, 0)} payment-related errors detected

**Business Impact:**
- **Revenue Risk**: Failed payments directly impact revenue
- **User Experience**: Checkout failures lead to cart abandonment
- **Reputation**: Payment issues affect customer trust

**Immediate Actions:**
1. **Contact** payment gateway provider about timeout issues
2. **Implement** retry logic for failed transactions
3. **Add** fallback payment methods
4. **Monitor** transaction success rates in real-time

**Long-term Solutions:**
- Multi-gateway failover strategy
- Enhanced payment monitoring dashboard
- Proactive payment health alerts`;
  }

  private generateGeneralResponse(errorPatterns: any[], serviceHealth: any[], correlations: any[]): string {
    const totalErrors = serviceHealth.reduce((sum, s) => sum + s.errors, 0);
    const totalWarnings = serviceHealth.reduce((sum, s) => sum + s.warnings, 0);

    return `## 📊 System Overview & Insights

**Current System Health:**
- **${totalErrors}** total errors across all services
- **${totalWarnings}** warnings requiring attention
- **${errorPatterns.length}** distinct error patterns identified

**Top Issues:**
${errorPatterns.slice(0, 3).map((p, i) => 
  `${i + 1}. \`${p.pattern}\` - ${p.count} occurrences`
).join('\n')}

**Service Performance:**
${serviceHealth.slice(0, 5).map(s => 
  `- **${s.service}**: ${s.healthScore}% health (${s.errors} errors)`
).join('\n')}

**Key Insights:**
- **Most Active**: Cross-platform correlation shows coordinated issue discussions
- **Trending**: Error patterns suggest infrastructure strain during peak hours
- **Priority**: Payment and database services need immediate attention

**Recommended Focus Areas:**
1. **Stabilize** payment processing pipeline
2. **Optimize** database connection management  
3. **Enhance** monitoring and alerting systems
4. **Review** recent deployments for potential regressions`;
  }
}
