import { tools, getToolByName, ToolResult } from './agent-tools';

// Realistic AI Agent following ReAct pattern (Reasoning + Acting)
export interface ThinkingStep {
  type: 'thought' | 'action' | 'observation' | 'reflection';
  content: string;
  timestamp: Date;
  confidence?: number;
  metadata?: Record<string, any>;
}

export interface ToolCall {
  toolName: string;
  parameters: Record<string, any>;
  reasoning: string;
}

export interface AgentState {
  query: string;
  goal: string;
  thinking: ThinkingStep[];
  context: Record<string, any>;
  toolResults: Array<{ call: ToolCall; result: ToolResult }>;
  conclusion?: string;
  confidence: number;
}

export class RealisticAgent {
  private state: AgentState;
  private maxIterations = 8;
  private currentIteration = 0;

  constructor() {
    this.state = {
      query: '',
      goal: '',
      thinking: [],
      context: {},
      toolResults: [],
      confidence: 0
    };
  }

  async processQuery(query: string): Promise<{
    response: string;
    thinking: ThinkingStep[];
    toolCalls: Array<{ call: ToolCall; result: ToolResult }>;
    confidence: number;
  }> {
    this.state.query = query;
    this.currentIteration = 0;
    this.state.thinking = [];
    this.state.toolResults = [];
    this.state.context = {};

    // Phase 1: Initial Analysis & Goal Setting
    await this.think("Analyzing user query to understand intent and required information...");
    const goalAnalysis = this.analyzeQuery(query);
    this.state.goal = goalAnalysis.goal;
    
    await this.think(`Goal identified: ${goalAnalysis.goal}`, 0.8);
    await this.think(`Key areas to investigate: ${goalAnalysis.areas.join(', ')}`, 0.7);

    // Phase 2: Planning & Reasoning Loop
    let shouldContinue = true;
    while (shouldContinue && this.currentIteration < this.maxIterations) {
      this.currentIteration++;
      
      const nextAction = await this.planNextAction();
      
      if (nextAction.type === 'conclude') {
        shouldContinue = false;
        await this.think("I have sufficient information to provide a comprehensive answer.");
        break;
      }

      if (nextAction.type === 'tool_call') {
        await this.executeToolCall(nextAction.toolCall!);
      }

      // Reflection after each action
      await this.reflect();
    }

    // Phase 3: Final Synthesis
    const conclusion = await this.synthesizeFindings();
    this.state.conclusion = conclusion;

    return {
      response: conclusion,
      thinking: this.state.thinking,
      toolCalls: this.state.toolResults,
      confidence: this.state.confidence
    };
  }

  private analyzeQuery(query: string): { goal: string; areas: string[]; priority: string } {
    const lowercaseQuery = query.toLowerCase();
    
    // Intent classification
    if (lowercaseQuery.includes('error') || lowercaseQuery.includes('fail') || lowercaseQuery.includes('critical')) {
      return {
        goal: 'Identify and analyze critical errors or failures in the system',
        areas: ['error logs', 'affected services', 'incident reports', 'service metrics'],
        priority: 'high'
      };
    } else if (lowercaseQuery.includes('pattern') || lowercaseQuery.includes('trend') || lowercaseQuery.includes('recurring')) {
      return {
        goal: 'Analyze patterns and trends across system observability data',
        areas: ['error patterns', 'cross-platform correlations', 'historical data'],
        priority: 'medium'
      };
    } else if (lowercaseQuery.includes('why') || lowercaseQuery.includes('cause') || lowercaseQuery.includes('root')) {
      return {
        goal: 'Perform root cause analysis to identify underlying issues',
        areas: ['error logs', 'service dependencies', 'recent changes', 'correlation analysis'],
        priority: 'high'
      };
    } else if (lowercaseQuery.includes('performance') || lowercaseQuery.includes('slow') || lowercaseQuery.includes('latency')) {
      return {
        goal: 'Investigate performance issues and optimization opportunities',
        areas: ['service metrics', 'response times', 'resource utilization'],
        priority: 'medium'
      };
    } else if (lowercaseQuery.includes('predict') || lowercaseQuery.includes('forecast')) {
      return {
        goal: 'Predict potential issues based on current trends and patterns',
        areas: ['trend analysis', 'capacity planning', 'predictive patterns'],
        priority: 'low'
      };
    }

    return {
      goal: 'Provide comprehensive system observability insights',
      areas: ['general health', 'recent activity', 'key metrics'],
      priority: 'medium'
    };
  }

  private async planNextAction(): Promise<{ type: 'tool_call' | 'conclude'; toolCall?: ToolCall }> {
    await this.think("Planning next action based on current information...");

    const query = this.state.query.toLowerCase();
    const hasLogData = this.state.toolResults.some(r => r.call.toolName === 'query_logs');
    const hasSlackData = this.state.toolResults.some(r => r.call.toolName === 'search_slack');
    const hasLinearData = this.state.toolResults.some(r => r.call.toolName === 'query_linear');
    const hasMetrics = this.state.toolResults.some(r => r.call.toolName === 'get_service_metrics');

    // Priority-based action planning
    if (!hasLogData && (query.includes('error') || query.includes('log') || this.currentIteration === 1)) {
      await this.think("I need to check the error logs first to understand what's happening.");
      return {
        type: 'tool_call',
        toolCall: {
          toolName: 'query_logs',
          parameters: {
            query: this.extractKeywordsFromQuery(['error', 'payment', 'database', 'timeout', 'fail']),
            level: 'ERROR',
            timeRange: '24h'
          },
          reasoning: 'Starting with error logs to identify critical issues and patterns'
        }
      };
    }

    if (!hasMetrics && this.state.toolResults.length > 0) {
      await this.think("I should check service metrics to understand system health.");
      return {
        type: 'tool_call',
        toolCall: {
          toolName: 'get_service_metrics',
          parameters: { timeRange: '24h' },
          reasoning: 'Getting service metrics to assess overall system health'
        }
      };
    }

    if (!hasSlackData && (query.includes('incident') || query.includes('report') || query.includes('user'))) {
      await this.think("I should check Slack for any incident reports or team discussions.");
      return {
        type: 'tool_call',
        toolCall: {
          toolName: 'search_slack',
          parameters: {
            query: this.extractKeywordsFromQuery(['error', 'down', 'issue', 'problem']),
            channel: '#incidents',
            timeRange: '24h'
          },
          reasoning: 'Checking Slack for incident reports and team discussions'
        }
      };
    }

    if (!hasLinearData && (query.includes('fix') || query.includes('ticket') || query.includes('issue'))) {
      await this.think("I should check Linear for any related tickets or ongoing work.");
      return {
        type: 'tool_call',
        toolCall: {
          toolName: 'query_linear',
          parameters: {
            query: this.extractKeywordsFromQuery(['error', 'bug', 'payment', 'database']),
            status: 'In Progress'
          },
          reasoning: 'Checking Linear for related tickets and ongoing issue resolution'
        }
      };
    }

    // If we have basic data, do pattern analysis
    if (hasLogData && !this.state.toolResults.some(r => r.call.toolName === 'analyze_error_pattern')) {
      const keywords = this.extractKeywordsFromQuery(['payment', 'database', 'timeout', 'memory', 'connection']);
      if (keywords) {
        await this.think("I have log data. Now I'll analyze patterns to identify correlations.");
        return {
          type: 'tool_call',
          toolCall: {
            toolName: 'analyze_error_pattern',
            parameters: {
              pattern: keywords,
              timeRange: '24h',
              includeCorrelations: true
            },
            reasoning: 'Analyzing error patterns to identify correlations across data sources'
          }
        };
      }
    }

    // If we have sufficient data, conclude
    if (this.state.toolResults.length >= 2) {
      await this.think("I have sufficient data from multiple sources to provide a comprehensive analysis.");
      return { type: 'conclude' };
    }

    // Fallback: get general metrics
    await this.think("Getting general system overview to provide baseline context.");
    return {
      type: 'tool_call',
      toolCall: {
        toolName: 'get_service_metrics',
        parameters: {},
        reasoning: 'Getting general system metrics for baseline context'
      }
    };
  }

  private async executeToolCall(toolCall: ToolCall): Promise<void> {
    await this.think(`Action: Using ${toolCall.toolName} tool`, 0.9, { action: 'tool_call', tool: toolCall.toolName });
    await this.think(`Reasoning: ${toolCall.reasoning}`, 0.8);

    const tool = getToolByName(toolCall.toolName);
    if (!tool) {
      await this.think(`Error: Tool ${toolCall.toolName} not found`, 0.1);
      return;
    }

    try {
      const startTime = Date.now();
      const result = await tool.execute(toolCall.parameters);
      const executionTime = Date.now() - startTime;

      this.state.toolResults.push({ call: toolCall, result });

      // Observation phase
      await this.think(
        `Observation: ${tool.name} completed in ${executionTime}ms`,
        result.success ? 0.9 : 0.3,
        { 
          type: 'observation',
          tool: toolCall.toolName,
          success: result.success,
          executionTime,
          dataPoints: this.extractDataSummary(result)
        }
      );

      if (result.success) {
        const summary = this.extractDataSummary(result);
        await this.think(`Found: ${summary}`, 0.8);
        
        // Update context with new information
        this.updateContext(toolCall.toolName, result.data);
      } else {
        await this.think(`Error: ${result.error}`, 0.2);
      }

    } catch (error) {
      await this.think(`Unexpected error executing ${toolCall.toolName}: ${error}`, 0.1);
    }
  }

  private async reflect(): Promise<void> {
    await this.think("Reflecting on gathered information...", 0.7, { type: 'reflection' });

    const insights = [];
    
    // Analyze what we've learned so far
    if (this.state.context.errors && this.state.context.errors.length > 0) {
      insights.push(`Identified ${this.state.context.errors.length} types of errors`);
    }

    if (this.state.context.affectedServices && this.state.context.affectedServices.length > 0) {
      insights.push(`${this.state.context.affectedServices.length} services are affected`);
    }

    if (this.state.context.correlations) {
      insights.push("Found cross-platform correlations indicating systemic issues");
    }

    if (this.state.context.activeIncidents) {
      insights.push("Active incidents detected in team communications");
    }

    if (insights.length > 0) {
      await this.think(`Key insights so far: ${insights.join('; ')}`, 0.8);
    }

    // Determine if we need more information
    const informationGaps = this.identifyInformationGaps();
    if (informationGaps.length > 0) {
      await this.think(`Information gaps: ${informationGaps.join(', ')}`, 0.6);
    }
  }

  private async synthesizeFindings(): Promise<string> {
    await this.think("Synthesizing all findings into comprehensive response...", 0.9);

    const context = this.state.context;
    let response = `## 🔍 Analysis Results\n\n`;

    // Executive Summary
    if (context.errors && context.errors.length > 0) {
      response += `**Critical Findings:**\n`;
      response += `- ${context.errors.length} error types identified\n`;
      if (context.affectedServices) {
        response += `- ${context.affectedServices.length} services affected: ${context.affectedServices.join(', ')}\n`;
      }
      response += `\n`;
    }

    // Error Analysis
    if (context.topError) {
      response += `**Primary Issue:**\n`;
      response += `- **Error**: ${context.topError.message}\n`;
      response += `- **Frequency**: ${context.topError.count} occurrences\n`;
      response += `- **Service**: ${context.topError.service}\n\n`;
    }

    // Cross-Platform Correlation
    if (context.correlations) {
      response += `**Cross-Platform Evidence:**\n`;
      response += `- **Logs**: Error patterns detected\n`;
      if (context.slackActivity) {
        response += `- **Slack**: Team discussions in ${context.slackActivity.channels?.join(', ') || 'incident channels'}\n`;
      }
      if (context.linearTickets) {
        response += `- **Linear**: ${context.linearTickets.length} related tickets found\n`;
      }
      response += `\n`;
    }

    // Service Health
    if (context.serviceHealth) {
      response += `**Service Health Status:**\n`;
      Object.entries(context.serviceHealth).forEach(([service, health]: [string, any]) => {
        const status = health.errorRate > 0.02 ? "🔴 Critical" : health.errorRate > 0.01 ? "🟡 Warning" : "🟢 Healthy";
        response += `- **${service}**: ${status} (${(health.uptime * 100).toFixed(1)}% uptime, ${(health.errorRate * 100).toFixed(2)}% error rate)\n`;
      });
      response += `\n`;
    }

    // Recommendations
    response += `**Recommended Actions:**\n`;
    const recommendations = this.generateRecommendations();
    recommendations.forEach((rec, index) => {
      response += `${index + 1}. ${rec}\n`;
    });

    // Update confidence based on data completeness
    this.state.confidence = this.calculateConfidence();
    
    response += `\n**Analysis Confidence**: ${(this.state.confidence * 100).toFixed(0)}%`;
    response += `\n**Data Sources**: ${this.state.toolResults.length} tools used, ${this.state.thinking.length} reasoning steps`;

    await this.think(`Generated comprehensive response with ${recommendations.length} recommendations`, 0.9);

    return response;
  }

  private async think(content: string, confidence: number = 0.7, metadata?: Record<string, any>): Promise<void> {
    const step: ThinkingStep = {
      type: metadata?.type || 'thought',
      content,
      timestamp: new Date(),
      confidence,
      metadata
    };
    
    this.state.thinking.push(step);
    
    // Simulate realistic thinking time
    await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 300));
  }

  private extractKeywordsFromQuery(possibleKeywords: string[]): string {
    const query = this.state.query.toLowerCase();
    const found = possibleKeywords.find(keyword => query.includes(keyword));
    return found || possibleKeywords[0];
  }

  private extractDataSummary(result: ToolResult): string {
    if (!result.success || !result.data) return "No data returned";

    const data = result.data;
    
    if (data.results) {
      return `${data.results.length} log entries, ${data.totalCount || 0} total occurrences`;
    }
    
    if (data.issues) {
      return `${data.issues.length} Linear issues found`;
    }
    
    if (data.messages) {
      return `${data.messages.length} Slack messages from ${data.channel}`;
    }
    
    if (data.allServices) {
      return `${Object.keys(data.allServices).length} services monitored`;
    }
    
    if (data.pattern) {
      return `Pattern analysis for "${data.pattern}" completed`;
    }
    
    return "Data retrieved successfully";
  }

  private updateContext(toolName: string, data: any): void {
    switch (toolName) {
      case 'query_logs':
        if (data.results) {
          this.state.context.errors = data.results;
          this.state.context.topError = data.results[0];
          this.state.context.affectedServices = [...new Set(data.results.map((r: any) => r.service))];
        }
        break;
        
      case 'search_slack':
        this.state.context.slackActivity = data;
        this.state.context.activeIncidents = data.messages?.length > 0;
        break;
        
      case 'query_linear':
        this.state.context.linearTickets = data.issues || [];
        break;
        
      case 'get_service_metrics':
        this.state.context.serviceHealth = data.allServices || { [data.service]: data.metrics };
        this.state.context.alerts = data.alerts || [];
        break;
        
      case 'analyze_error_pattern':
        this.state.context.correlations = data.correlations;
        this.state.context.patternAnalysis = data;
        break;
    }
  }

  private identifyInformationGaps(): string[] {
    const gaps = [];
    
    if (!this.state.context.errors) gaps.push("error data");
    if (!this.state.context.serviceHealth) gaps.push("service metrics");
    if (!this.state.context.slackActivity && this.state.query.includes('incident')) gaps.push("incident reports");
    if (!this.state.context.correlations && this.state.toolResults.length > 1) gaps.push("correlation analysis");
    
    return gaps;
  }

  private generateRecommendations(): string[] {
    const recommendations = [];
    const context = this.state.context;
    
    if (context.topError) {
      recommendations.push(`**Immediate**: Investigate ${context.topError.service} - ${context.topError.message}`);
    }
    
    if (context.alerts && context.alerts.length > 0) {
      recommendations.push(`**Monitor**: ${context.alerts.length} active alerts require attention`);
    }
    
    if (context.correlations) {
      recommendations.push(`**Analyze**: Cross-platform correlations suggest systemic issues`);
    }
    
    if (context.linearTickets && context.linearTickets.length > 0) {
      recommendations.push(`**Coordinate**: Review ${context.linearTickets.length} related Linear tickets`);
    }
    
    if (context.activeIncidents) {
      recommendations.push(`**Communicate**: Follow up on incident discussions in Slack`);
    }
    
    // Default recommendations
    if (recommendations.length === 0) {
      recommendations.push("**Review**: Monitor system health metrics regularly");
      recommendations.push("**Prepare**: Set up proactive alerting for critical services");
    }
    
    return recommendations;
  }

  private calculateConfidence(): number {
    let confidence = 0.5; // Base confidence
    
    // Increase confidence based on data sources
    confidence += this.state.toolResults.length * 0.1;
    
    // Increase confidence if we found errors
    if (this.state.context.errors) confidence += 0.2;
    
    // Increase confidence if we have correlations
    if (this.state.context.correlations) confidence += 0.15;
    
    // Increase confidence if analysis was comprehensive
    if (this.state.thinking.length > 10) confidence += 0.1;
    
    return Math.min(confidence, 0.95); // Cap at 95%
  }
}
