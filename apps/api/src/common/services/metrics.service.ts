import { Injectable } from '@nestjs/common';

interface Bucket {
  method: string;
  path: string;
  status: number;
  count: number;
  sumSeconds: number;
  buckets: number[];
}

const BUCKET_BOUNDS = [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];

@Injectable()
export class MetricsService {
  private readonly requests = new Map<string, Bucket>();

  record(method: string, path: string, status: number, durationMs: number): void {
    const key = `${method}|${path}|${status}`;
    let bucket = this.requests.get(key);
    if (!bucket) {
      bucket = {
        method,
        path,
        status,
        count: 0,
        sumSeconds: 0,
        buckets: BUCKET_BOUNDS.map(() => 0),
      };
      this.requests.set(key, bucket);
    }
    const seconds = durationMs / 1000;
    bucket.count += 1;
    bucket.sumSeconds += seconds;
    BUCKET_BOUNDS.forEach((bound, index) => {
      if (seconds <= bound) bucket!.buckets[index] += 1;
    });
  }

  render(): string {
    const lines: string[] = [
      '# HELP http_requests_total Total HTTP requests.',
      '# TYPE http_requests_total counter',
    ];
    for (const b of this.requests.values()) {
      lines.push(
        `http_requests_total{method="${b.method}",path="${b.path}",status="${b.status}"} ${b.count}`,
      );
    }

    lines.push(
      '# HELP http_request_duration_seconds HTTP request latency.',
      '# TYPE http_request_duration_seconds histogram',
    );
    for (const b of this.requests.values()) {
      BUCKET_BOUNDS.forEach((bound, index) => {
        lines.push(
          `http_request_duration_seconds_bucket{method="${b.method}",path="${b.path}",le="${bound}"} ${b.buckets[index]}`,
        );
      });
      lines.push(
        `http_request_duration_seconds_bucket{method="${b.method}",path="${b.path}",le="+Inf"} ${b.count}`,
      );
      lines.push(
        `http_request_duration_seconds_sum{method="${b.method}",path="${b.path}"} ${b.sumSeconds}`,
      );
      lines.push(
        `http_request_duration_seconds_count{method="${b.method}",path="${b.path}"} ${b.count}`,
      );
    }

    return lines.join('\n') + '\n';
  }
}
