#!/usr/bin/env pwsh
<#
  Script to create Grafana dashboard for Project 1 (Cloud-Native Deployment)
  This dashboard focuses on:
  - Container deployment metrics
  - Performance analytics
  - CI/CD pipeline metrics
#>

param(
    [string]$GrafanaUrl = "http://localhost:3001",
    [string]$GrafanaUser = "admin",
    [string]$GrafanaPassword = "admin"
)

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "Creating Project 1 Grafana Dashboard" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Base64 encode credentials
$Credential = "$($GrafanaUser):$($GrafanaPassword)"
$CredentialBytes = [System.Text.Encoding]::UTF8.GetBytes($Credential)
$CredentialBase64 = [System.Convert]::ToBase64String($CredentialBytes)

# Project 1 Dashboard JSON
$DashboardJson = @{
    "dashboard" = @{
        "title" = "Project 1: Cloud-Native Deployment Analytics"
        "description" = "Real-time monitoring for Cloud-Native Application Deployment, Big Data Analytics, and CI/CD Pipeline"
        "tags" = @("project1", "cloud-native", "deployment", "analytics")
        "timezone" = "browser"
        "panels" = @(
            @{
                "id" = 1
                "title" = "Memory Usage (MB)"
                "type" = "graph"
                "gridPos" = @{"h" = 8; "w" = 6; "x" = 0; "y" = 0}
                "targets" = @(
                    @{
                        "expr" = "process_resident_memory_bytes{job='devops-backend'} / 1024 / 1024"
                        "refId" = "A"
                        "legendFormat" = "Memory (MB)"
                    }
                )
                "yaxes" = @(
                    @{"format" = "short"; "label" = "MB"}
                    @{"format" = "short"}
                )
            },
            @{
                "id" = 2
                "title" = "HTTP Request Rate (req/s)"
                "type" = "graph"
                "gridPos" = @{"h" = 8; "w" = 6; "x" = 6; "y" = 0}
                "targets" = @(
                    @{
                        "expr" = "rate(http_requests_total[1m])"
                        "refId" = "A"
                        "legendFormat" = "{{method}} {{route}}"
                    }
                )
                "yaxes" = @(
                    @{"format" = "reqps"}
                    @{"format" = "short"}
                )
            },
            @{
                "id" = 3
                "title" = "API Response Latency p95 (ms)"
                "type" = "graph"
                "gridPos" = @{"h" = 8; "w" = 6; "x" = 12; "y" = 0}
                "targets" = @(
                    @{
                        "expr" = "histogram_quantile(0.95, http_request_duration_seconds_bucket) * 1000"
                        "refId" = "A"
                        "legendFormat" = "p95 Latency"
                    }
                )
                "yaxes" = @(
                    @{"format" = "ms"}
                    @{"format" = "short"}
                )
            },
            @{
                "id" = 4
                "title" = "HTTP Errors (4xx & 5xx)"
                "type" = "graph"
                "gridPos" = @{"h" = 8; "w" = 6; "x" = 18; "y" = 0}
                "targets" = @(
                    @{
                        "expr" = "rate(http_requests_total{status_code=~'4..|5..'} [1m])"
                        "refId" = "A"
                        "legendFormat" = "{{status_code}} Errors"
                    }
                )
                "yaxes" = @(
                    @{"format" = "reqps"}
                    @{"format" = "short"}
                )
            },
            @{
                "id" = 5
                "title" = "Active Connections"
                "type" = "stat"
                "gridPos" = @{"h" = 4; "w" = 6; "x" = 0; "y" = 8}
                "targets" = @(
                    @{
                        "expr" = "active_connections"
                        "refId" = "A"
                    }
                )
            },
            @{
                "id" = 6
                "title" = "CPU Usage (%)"
                "type" = "stat"
                "gridPos" = @{"h" = 4; "w" = 6; "x" = 6; "y" = 8}
                "targets" = @(
                    @{
                        "expr" = "rate(process_cpu_seconds_total[5m]) * 100"
                        "refId" = "A"
                    }
                )
            },
            @{
                "id" = 7
                "title" = "Event Loop Lag (ms)"
                "type" = "stat"
                "gridPos" = @{"h" = 4; "w" = 6; "x" = 12; "y" = 8}
                "targets" = @(
                    @{
                        "expr" = "nodejs_eventloop_lag_seconds * 1000"
                        "refId" = "A"
                    }
                )
            },
            @{
                "id" = 8
                "title" = "Heap Memory (MB)"
                "type" = "stat"
                "gridPos" = @{"h" = 4; "w" = 6; "x" = 18; "y" = 8}
                "targets" = @(
                    @{
                        "expr" = "nodejs_heap_size_bytes / 1024 / 1024"
                        "refId" = "A"
                    }
                )
            }
        )
        "refresh" = "10s"
        "schemaVersion" = 30
        "version" = 0
    }
    "overwrite" = $true
} | ConvertTo-Json -Depth 10

# Create dashboard
Write-Host "Creating dashboard in Grafana..." -ForegroundColor Yellow
Write-Host "URL: $GrafanaUrl" -ForegroundColor Gray

try {
    $Headers = @{
        "Authorization" = "Basic $CredentialBase64"
        "Content-Type" = "application/json"
    }
    
    $Response = Invoke-WebRequest `
        -Uri "$GrafanaUrl/api/dashboards/db" `
        -Method Post `
        -Headers $Headers `
        -Body $DashboardJson `
        -UseBasicParsing
    
    $Result = $Response.Content | ConvertFrom-Json
    
    if ($Result.id) {
        Write-Host ""
        Write-Host "Dashboard created successfully!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Dashboard Details:" -ForegroundColor Cyan
        Write-Host "  ID: $($Result.id)" -ForegroundColor Gray
        Write-Host "  URL: $($Result.url)" -ForegroundColor Gray
        Write-Host "  Title: $($Result.title)" -ForegroundColor Gray
        Write-Host ""
        Write-Host "Full Dashboard URL:" -ForegroundColor Cyan
        Write-Host "  $GrafanaUrl/d/$($Result.uid)" -ForegroundColor Yellow
        Write-Host ""
    } else {
        Write-Host "Error creating dashboard:" -ForegroundColor Red
        Write-Host $Response.Content -ForegroundColor Red
    }
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
    Write-Host "Make sure Grafana is running at $GrafanaUrl" -ForegroundColor Yellow
}

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Access Points:" -ForegroundColor Cyan
Write-Host ""
Write-Host "Grafana Dashboards:" -ForegroundColor Yellow
Write-Host "  http://localhost:3001" -ForegroundColor Gray
Write-Host "  (Login: admin / admin)" -ForegroundColor Gray
Write-Host ""
Write-Host "Prometheus Query UI:" -ForegroundColor Yellow
Write-Host "  http://localhost:9090" -ForegroundColor Gray
Write-Host ""
Write-Host "Backend Metrics Endpoint:" -ForegroundColor Yellow
Write-Host "  http://localhost:5001/metrics" -ForegroundColor Gray
Write-Host ""
Write-Host "Project 1 Frontend:" -ForegroundColor Yellow
Write-Host "  http://localhost:3000/p1/monitoring" -ForegroundColor Gray
Write-Host ""
