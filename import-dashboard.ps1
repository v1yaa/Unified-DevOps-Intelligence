#!/usr/bin/env pwsh

# Grafana Dashboard Import Script

$grafanaUrl = "http://localhost:3001"
$username = "admin"
$password = "admin"

# Create Basic Auth header
$pair = "$($username):$($password)"
$encodedPair = [System.Convert]::ToBase64String([System.Text.Encoding]::ASCII.GetBytes($pair))
$headers = @{
    "Authorization" = "Basic $encodedPair"
    "Content-Type" = "application/json"
}

# Minimal dashboard to test import
$minimalDashboard = @{
    "dashboard" = @{
        "title" = "DevOps Backend Metrics"
        "tags" = @("devops", "prometheus", "backend")
        "timezone" = "browser"
        "schemaVersion" = 38
        "version" = 0
        "refresh" = "10s"
        "time" = @{
            "from" = "now-1h"
            "to" = "now"
        }
        "panels" = @(
            @{
                "id" = 1
                "title" = "Memory Usage (MB)"
                "type" = "stat"
                "gridPos" = @{"x" = 0; "y" = 0; "w" = 6; "h" = 4}
                "targets" = @(
                    @{
                        "expr" = "process_resident_memory_bytes / 1024 / 1024"
                        "refId" = "A"
                    }
                )
                "fieldConfig" = @{
                    "defaults" = @{
                        "unit" = "short"
                        "custom" = @{}
                    }
                }
            },
            @{
                "id" = 2
                "title" = "Request Rate (req/s)"
                "type" = "timeseries"
                "gridPos" = @{"x" = 6; "y" = 0; "w" = 6; "h" = 4}
                "targets" = @(
                    @{
                        "expr" = "rate(http_requests_total[1m])"
                        "refId" = "A"
                    }
                )
                "fieldConfig" = @{
                    "defaults" = @{
                        "unit" = "short"
                        "custom" = @{}
                    }
                }
            },
            @{
                "id" = 3
                "title" = "Latency p95 (ms)"
                "type" = "timeseries"
                "gridPos" = @{"x" = 12; "y" = 0; "w" = 6; "h" = 4}
                "targets" = @(
                    @{
                        "expr" = "histogram_quantile(0.95, http_request_duration_seconds_bucket) * 1000"
                        "refId" = "A"
                    }
                )
                "fieldConfig" = @{
                    "defaults" = @{
                        "unit" = "ms"
                        "custom" = @{}
                    }
                }
            },
            @{
                "id" = 4
                "title" = "Errors (4xx & 5xx)"
                "type" = "timeseries"
                "gridPos" = @{"x" = 18; "y" = 0; "w" = 6; "h" = 4}
                "targets" = @(
                    @{
                        "expr" = "http_requests_total{status_code=~`"[45]..`"}"
                        "refId" = "A"
                    }
                )
                "fieldConfig" = @{
                    "defaults" = @{
                        "unit" = "short"
                        "custom" = @{}
                    }
                }
            }
        )
    }
    "overwrite" = $true
}

$body = $minimalDashboard | ConvertTo-Json -Depth 10

Write-Host "Attempting to import dashboard to $grafanaUrl..."

try {
    $response = Invoke-WebRequest `
        -Uri "$grafanaUrl/api/dashboards/db" `
        -Method POST `
        -Headers $headers `
        -Body $body `
        -UseBasicParsing

    $result = $response.Content | ConvertFrom-Json
    Write-Host @"
✅ SUCCESS!
Dashboard imported: $($result.title)
ID: $($result.id)
UID: $($result.uid)
Message: $($result.message)

View at: $grafanaUrl/d/$($result.uid)/$($result.slug)
"@
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)"
    Write-Host "Status: $($_.Exception.Response.StatusCode)"
    try {
        $errorBody = $_.Exception.Response.GetResponseStream() | ForEach-Object { [System.IO.StreamReader]::new($_).ReadToEnd() }
        Write-Host "Details: $errorBody"
    } catch {}
}
