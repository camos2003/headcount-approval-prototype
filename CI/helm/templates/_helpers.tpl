{{/* Chart name + release-aware fullname helpers. */}}

{{- define "headcount-approval-process.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "headcount-approval-process.fullname" -}}
{{- if .Values.fullnameOverride -}}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- $name := default .Chart.Name .Values.nameOverride -}}
{{- if contains $name .Release.Name -}}
{{- .Release.Name | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- end -}}
{{- end -}}

{{- define "headcount-approval-process.labels" -}}
app.kubernetes.io/name: {{ include "headcount-approval-process.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" }}
{{- end -}}

{{- define "headcount-approval-process.appName" -}}
{{- printf "%s-web" (include "headcount-approval-process.fullname" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "headcount-approval-process.appSelectorLabels" -}}
app.kubernetes.io/name: {{ include "headcount-approval-process.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/component: web
{{- end -}}

{{/* Name of the Secret holding the Mongo/Cosmos connection string.
     Prefer a Key Vault-backed Secret (mongo.existingSecret, via akv2k8s);
     otherwise the chart renders a dev-only fallback Secret. */}}
{{- define "headcount-approval-process.mongoSecretName" -}}
{{- if .Values.mongo.existingSecret -}}
{{- .Values.mongo.existingSecret -}}
{{- else -}}
{{- printf "%s-mongo" (include "headcount-approval-process.fullname" .) -}}
{{- end -}}
{{- end -}}
