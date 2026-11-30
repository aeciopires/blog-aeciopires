---
title: "VictoriaMetrics (cluster mode) HomeLab with just 1 command"
slug: "homelab-do-victoriametrics-cluster-mode-com-apenas-1-comando"
date: 2025-05-09T11:04:43-03:00
lastmod: 2026-11-20T12:00:00-03:00
draft: false
categories: ["cluster", "devops", "docker", "git", "gitops", "kubernetes", "prometheus", "tutoriais"]
tags: ["victoriametrics", "homelab", "observability", "kubernetes", "argocd"]
description: "VictoriaMetrics is a fast, cost-effective, and scalable time series database. It can be used as long-term remote storage for…"
sourceHash: "421ef552731601db"
---

{{< alert icon="circle-info" >}}
**Updated on:** November 20, 2026
{{< /alert >}}

[VictoriaMetrics](https://victoriametrics.com/) is a fast, cost-effective, and scalable time series database. It can be used as long-term remote storage for [Prometheus](https://prometheus.io/).

I worked at Sensedia for almost 5 years and used VictoriaMetrics in production, collecting metrics from more than 100 clusters ([EKS](https://aws.amazon.com/pt/eks/) and [GKE](https://cloud.google.com/kubernetes-engine?hl=pt-BR)), running hundreds of pods in each cluster and going through 5 Black Fridays without any downtime in the monitoring stack.

Details about this use case can be found at the following links:

- [en-US] [https://victoriametrics.com/case-studies/sensedia/](https://victoriametrics.com/case-studies/sensedia/)
- [en-US] [https://docs.victoriametrics.com/casestudies/#sensedia](https://docs.victoriametrics.com/casestudies/#sensedia)
- [en-US] [https://nordicapis.com/api-monitoring-with-prometheus-grafana-alertmanager-and-victoriametrics/](https://nordicapis.com/api-monitoring-with-prometheus-grafana-alertmanager-and-victoriametrics/)
- [es] [https://www.sensedia.com.es/post/seguimiento-con-prometheus-grafana-alertmanager-and-victoriametrics](https://www.sensedia.com.es/post/seguimiento-con-prometheus-grafana-alertmanager-and-victoriametrics)
- [pt-BR] [https://www.sensedia.com.br/post/monitoramento-de-aplicacoes-com-prometheus-grafana-alertmanager-e-victoriametrics](https://www.sensedia.com.br/post/monitoramento-de-aplicacoes-com-prometheus-grafana-alertmanager-e-victoriametrics)
- [pt-BR] [https://speakerdeck.com/aeciopires/monitoramento-de-aplicacoes-com-prometheus-grafana-alertmanager-e-victoriametrics](https://speakerdeck.com/aeciopires/monitoramento-de-aplicacoes-com-prometheus-grafana-alertmanager-e-victoriametrics)
- Slides (pt-BR): [https://speakerdeck.com/aeciopires/monitoramento-de-aplicacoes-com-prometheus-grafana-alertmanager-e-victoriametrics](https://speakerdeck.com/aeciopires/monitoramento-de-aplicacoes-com-prometheus-grafana-alertmanager-e-victoriametrics)

But testing VictoriaMetrics in cluster mode is neither easy nor cheap...

To help with that, I just published the [https://github.com/aeciopires/learning-victoriametrics](https://github.com/aeciopires/learning-victoriametrics) repository, which contains automation and documentation on how to create a HomeLab.

I hope this helps you learn VictoriaMetrics.
