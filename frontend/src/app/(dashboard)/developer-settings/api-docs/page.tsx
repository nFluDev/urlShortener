'use client';

import { useState } from 'react';
import { BookOpen, Copy, Check, ChevronRight, ArrowLeft, Code2, Shield, Zap, Globe } from 'lucide-react';
import { copyToClipboard } from '@/lib/utils';
import Link from 'next/link';

const BASE_URL = typeof window !== 'undefined' ? window.location.origin : 'https://r.nflu.dev';

type Lang =
  | 'curl'
  | 'js'
  | 'ts'
  | 'python'
  | 'go'
  | 'java'
  | 'csharp'
  | 'rust'
  | 'php'
  | 'ruby'
  | 'swift'
  | 'kotlin'
  | 'dart'
  | 'cpp';

const LANGS: { id: Lang; label: string }[] = [
  { id: 'curl', label: 'cURL' },
  { id: 'js', label: 'JavaScript' },
  { id: 'ts', label: 'TypeScript' },
  { id: 'python', label: 'Python' },
  { id: 'go', label: 'Go' },
  { id: 'java', label: 'Java' },
  { id: 'csharp', label: 'C#' },
  { id: 'rust', label: 'Rust' },
  { id: 'php', label: 'PHP' },
  { id: 'ruby', label: 'Ruby' },
  { id: 'swift', label: 'Swift' },
  { id: 'kotlin', label: 'Kotlin' },
  { id: 'dart', label: 'Dart' },
  { id: 'cpp', label: 'C/C++' },
];

type Param = { name: string; type: string; required?: boolean; default?: string; description: string };

type Endpoint = {
  method: string;
  path: string;
  description: string;
  longDescription?: string;
  params?: Param[];
  body?: Param[];
  responses?: { code: number; description: string }[];
  examples: Partial<Record<Lang, string>>;
};

const methodColors: Record<string, string> = {
  GET: '#10b981',
  POST: '#6366f1',
  PATCH: '#f59e0b',
  DELETE: '#ef4444',
};

/* ── Endpoints ──────────────────────────────────────────────── */
const endpoints: Endpoint[] = [
  /* ── List links ── */
  {
    method: 'GET',
    path: '/api/links',
    description: 'List all your shortened links',
    longDescription:
      'Returns a paginated list of all links belonging to the authenticated user. Results are sorted by creation date (newest first).',
    params: [
      { name: 'page', type: 'integer', default: '1', description: 'Page number (1-based)' },
      { name: 'limit', type: 'integer', default: '20', description: 'Items per page (max 100)' },
      { name: 'search', type: 'string', description: 'Filter links by title or short code' },
    ],
    responses: [
      { code: 200, description: 'Paginated link list' },
      { code: 401, description: 'Missing or invalid API key' },
    ],
    examples: {
      curl: `curl -H "X-API-Key: sk_your_key" \\
  "${BASE_URL}/api/links?page=1&limit=20"`,
      js: `const res = await fetch('${BASE_URL}/api/links?page=1&limit=20', {
  headers: { 'X-API-Key': 'sk_your_key' },
});
const { data } = await res.json();
// data.links → array of link objects
// data.total → total count
console.log(data.links);`,
      ts: `interface Link {
  id: string;
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  title?: string;
  clicks: number;
  createdAt: string;
}

const res = await fetch('${BASE_URL}/api/links?page=1&limit=20', {
  headers: { 'X-API-Key': 'sk_your_key' },
});
const { data }: { data: { links: Link[]; total: number } } = await res.json();
console.log(data.links);`,
      python: `import requests

res = requests.get(
    '${BASE_URL}/api/links',
    params={'page': 1, 'limit': 20},
    headers={'X-API-Key': 'sk_your_key'},
)
data = res.json()['data']
for link in data['links']:
    print(f"{link['shortCode']} → {link['originalUrl']}")`,
      go: `package main

import (
    "encoding/json"
    "fmt"
    "io"
    "net/http"
)

func main() {
    req, _ := http.NewRequest("GET", "${BASE_URL}/api/links?page=1&limit=20", nil)
    req.Header.Set("X-API-Key", "sk_your_key")
    resp, err := http.DefaultClient.Do(req)
    if err != nil {
        panic(err)
    }
    defer resp.Body.Close()
    body, _ := io.ReadAll(resp.Body)
    var result map[string]any
    json.Unmarshal(body, &result)
    fmt.Println(result["data"])
}`,
      java: `import java.net.URI;
import java.net.http.*;

var client = HttpClient.newHttpClient();
var request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/links?page=1&limit=20"))
    .header("X-API-Key", "sk_your_key")
    .GET()
    .build();
var response = client.send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.body());`,
      csharp: `using var client = new HttpClient();
client.DefaultRequestHeaders.Add("X-API-Key", "sk_your_key");
var response = await client.GetAsync("${BASE_URL}/api/links?page=1&limit=20");
var json = await response.Content.ReadAsStringAsync();
Console.WriteLine(json);`,
      rust: `use reqwest::Client;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let client = Client::new();
    let res = client
        .get("${BASE_URL}/api/links")
        .query(&[("page", "1"), ("limit", "20")])
        .header("X-API-Key", "sk_your_key")
        .send()
        .await?
        .text()
        .await?;
    println!("{}", res);
    Ok(())
}`,
      php: `<?php
$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL            => '${BASE_URL}/api/links?page=1&limit=20',
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER     => ['X-API-Key: sk_your_key'],
]);
$response = curl_exec($ch);
curl_close($ch);
$data = json_decode($response, true)['data'];
foreach ($data['links'] as $link) {
    echo $link['shortCode'] . ' → ' . $link['originalUrl'] . PHP_EOL;
}`,
      ruby: `require 'net/http'
require 'json'
require 'uri'

uri = URI('${BASE_URL}/api/links')
uri.query = URI.encode_www_form(page: 1, limit: 20)
req = Net::HTTP::Get.new(uri)
req['X-API-Key'] = 'sk_your_key'
res = Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == 'https') { |h| h.request(req) }
data = JSON.parse(res.body)['data']
data['links'].each { |l| puts "#{l['shortCode']} → #{l['originalUrl']}" }`,
      swift: `import Foundation

var request = URLRequest(url: URL(string: "${BASE_URL}/api/links?page=1&limit=20")!)
request.setValue("sk_your_key", forHTTPHeaderField: "X-API-Key")
let (data, _) = try await URLSession.shared.data(for: request)
let json = try JSONSerialization.jsonObject(with: data) as! [String: Any]
print(json["data"] as Any)`,
      kotlin: `import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse

val client = HttpClient.newHttpClient()
val request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/links?page=1&limit=20"))
    .header("X-API-Key", "sk_your_key")
    .GET()
    .build()
val response = client.send(request, HttpResponse.BodyHandlers.ofString())
println(response.body())`,
      dart: `import 'package:http/http.dart' as http;
import 'dart:convert';

final response = await http.get(
  Uri.parse('${BASE_URL}/api/links?page=1&limit=20'),
  headers: {'X-API-Key': 'sk_your_key'},
);
final data = jsonDecode(response.body)['data'];
for (final link in data['links']) {
  print('\${link["shortCode"]} → \${link["originalUrl"]}');
}`,
      cpp: `#include <curl/curl.h>
#include <string>
#include <functional>

static size_t write_cb(char* ptr, size_t size, size_t nmemb, std::string* s) {
    s->append(ptr, size * nmemb);
    return size * nmemb;
}

int main() {
    CURL* curl = curl_easy_init();
    std::string response;
    struct curl_slist* headers = nullptr;
    headers = curl_slist_append(headers, "X-API-Key: sk_your_key");
    curl_easy_setopt(curl, CURLOPT_URL, "${BASE_URL}/api/links?page=1&limit=20");
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, write_cb);
    curl_easy_setopt(curl, CURLOPT_WRITEDATA, &response);
    curl_easy_perform(curl);
    curl_slist_free_all(headers);
    curl_easy_cleanup(curl);
    // response contains the JSON
}`,
    },
  },

  /* ── Create link ── */
  {
    method: 'POST',
    path: '/api/links',
    description: 'Create a new shortened link',
    longDescription:
      'Creates a new short link. Returns the generated short code and full short URL. You can optionally provide a custom alias — if taken, a 409 Conflict is returned.',
    body: [
      { name: 'originalUrl', type: 'string', required: true, description: 'The destination URL to shorten (must be a valid URL)' },
      { name: 'customAlias', type: 'string', required: false, description: 'Custom short code, e.g. "my-link" (alphanumeric + hyphens)' },
      { name: 'title', type: 'string', required: false, description: 'Human-readable title for this link' },
      { name: 'expiresAt', type: 'string (ISO 8601)', required: false, description: 'Expiry date/time after which the link stops redirecting' },
      { name: 'password', type: 'string', required: false, description: 'Password-protect the redirect' },
    ],
    responses: [
      { code: 201, description: 'Link created — returns full link object with shortUrl' },
      { code: 400, description: 'Validation error (invalid URL, alias format, etc.)' },
      { code: 401, description: 'Missing or invalid API key' },
      { code: 409, description: 'Custom alias already taken' },
    ],
    examples: {
      curl: `curl -X POST \\
  -H "X-API-Key: sk_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "originalUrl": "https://example.com/very/long/path",
    "customAlias": "my-link",
    "title": "My Link"
  }' \\
  "${BASE_URL}/api/links"`,
      js: `const res = await fetch('${BASE_URL}/api/links', {
  method: 'POST',
  headers: {
    'X-API-Key': 'sk_your_key',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    originalUrl: 'https://example.com/very/long/path',
    customAlias: 'my-link',   // optional
    title: 'My Link',         // optional
    // expiresAt: '2025-12-31T23:59:59Z',  // optional
  }),
});
const { data } = await res.json();
console.log('Short URL:', data.shortUrl);`,
      ts: `interface CreateLinkPayload {
  originalUrl: string;
  customAlias?: string;
  title?: string;
  expiresAt?: string;
  password?: string;
}

interface LinkResponse {
  id: string;
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  title?: string;
  createdAt: string;
}

const payload: CreateLinkPayload = {
  originalUrl: 'https://example.com/very/long/path',
  title: 'My Link',
};

const res = await fetch('${BASE_URL}/api/links', {
  method: 'POST',
  headers: { 'X-API-Key': 'sk_your_key', 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
const { data }: { data: LinkResponse } = await res.json();
console.log('Short URL:', data.shortUrl);`,
      python: `import requests

payload = {
    'originalUrl': 'https://example.com/very/long/path',
    'customAlias': 'my-link',   # optional
    'title': 'My Link',         # optional
}

res = requests.post(
    '${BASE_URL}/api/links',
    headers={'X-API-Key': 'sk_your_key'},
    json=payload,
)
res.raise_for_status()
data = res.json()['data']
print('Short URL:', data['shortUrl'])`,
      go: `package main

import (
    "bytes"
    "encoding/json"
    "fmt"
    "io"
    "net/http"
)

func main() {
    payload := map[string]string{
        "originalUrl":  "https://example.com/very/long/path",
        "customAlias":  "my-link",
        "title":        "My Link",
    }
    body, _ := json.Marshal(payload)
    req, _ := http.NewRequest("POST", "${BASE_URL}/api/links", bytes.NewBuffer(body))
    req.Header.Set("X-API-Key", "sk_your_key")
    req.Header.Set("Content-Type", "application/json")
    resp, err := http.DefaultClient.Do(req)
    if err != nil {
        panic(err)
    }
    defer resp.Body.Close()
    out, _ := io.ReadAll(resp.Body)
    fmt.Println(string(out))
}`,
      java: `import java.net.URI;
import java.net.http.*;

var body = """
    {
        "originalUrl": "https://example.com/very/long/path",
        "customAlias": "my-link",
        "title": "My Link"
    }
    """;
var request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/links"))
    .header("X-API-Key", "sk_your_key")
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString(body))
    .build();
var response = HttpClient.newHttpClient()
    .send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.body());`,
      csharp: `using var client = new HttpClient();
client.DefaultRequestHeaders.Add("X-API-Key", "sk_your_key");

var payload = new {
    originalUrl = "https://example.com/very/long/path",
    customAlias = "my-link",
    title = "My Link",
};
var content = new StringContent(
    System.Text.Json.JsonSerializer.Serialize(payload),
    System.Text.Encoding.UTF8,
    "application/json"
);
var response = await client.PostAsync("${BASE_URL}/api/links", content);
var json = await response.Content.ReadAsStringAsync();
Console.WriteLine(json);`,
      rust: `use reqwest::Client;
use serde_json::json;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let client = Client::new();
    let res = client
        .post("${BASE_URL}/api/links")
        .header("X-API-Key", "sk_your_key")
        .json(&json!({
            "originalUrl": "https://example.com/very/long/path",
            "customAlias": "my-link",
            "title": "My Link",
        }))
        .send()
        .await?
        .text()
        .await?;
    println!("{}", res);
    Ok(())
}`,
      php: `<?php
$payload = json_encode([
    'originalUrl' => 'https://example.com/very/long/path',
    'customAlias' => 'my-link',
    'title'       => 'My Link',
]);
$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL            => '${BASE_URL}/api/links',
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => $payload,
    CURLOPT_HTTPHEADER     => [
        'X-API-Key: sk_your_key',
        'Content-Type: application/json',
    ],
]);
$res  = curl_exec($ch);
curl_close($ch);
$data = json_decode($res, true)['data'];
echo 'Short URL: ' . $data['shortUrl'] . PHP_EOL;`,
      ruby: `require 'net/http'
require 'json'
require 'uri'

uri = URI('${BASE_URL}/api/links')
req = Net::HTTP::Post.new(uri, 'Content-Type' => 'application/json', 'X-API-Key' => 'sk_your_key')
req.body = JSON.generate(
  originalUrl: 'https://example.com/very/long/path',
  customAlias: 'my-link',
  title: 'My Link',
)
res = Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == 'https') { |h| h.request(req) }
data = JSON.parse(res.body)['data']
puts "Short URL: #{data['shortUrl']}"`,
      swift: `import Foundation

var request = URLRequest(url: URL(string: "${BASE_URL}/api/links")!)
request.httpMethod = "POST"
request.setValue("sk_your_key", forHTTPHeaderField: "X-API-Key")
request.setValue("application/json", forHTTPHeaderField: "Content-Type")
request.httpBody = try JSONSerialization.data(withJSONObject: [
    "originalUrl": "https://example.com/very/long/path",
    "customAlias": "my-link",
    "title": "My Link",
])
let (data, _) = try await URLSession.shared.data(for: request)
let json = try JSONSerialization.jsonObject(with: data) as! [String: Any]
print((json["data"] as! [String: Any])["shortUrl"] as Any)`,
      kotlin: `import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse

val body = """{"originalUrl":"https://example.com/very/long/path","customAlias":"my-link","title":"My Link"}"""
val request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/links"))
    .header("X-API-Key", "sk_your_key")
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString(body))
    .build()
val response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString())
println(response.body())`,
      dart: `import 'package:http/http.dart' as http;
import 'dart:convert';

final response = await http.post(
  Uri.parse('${BASE_URL}/api/links'),
  headers: {
    'X-API-Key': 'sk_your_key',
    'Content-Type': 'application/json',
  },
  body: jsonEncode({
    'originalUrl': 'https://example.com/very/long/path',
    'customAlias': 'my-link',
    'title': 'My Link',
  }),
);
final data = jsonDecode(response.body)['data'];
print('Short URL: \${data["shortUrl"]}');`,
      cpp: `#include <curl/curl.h>
#include <string>

static size_t write_cb(char* p, size_t s, size_t n, std::string* out) {
    out->append(p, s * n); return s * n;
}

int main() {
    const char* json = R"({"originalUrl":"https://example.com/very/long/path","title":"My Link"})";
    CURL* curl = curl_easy_init();
    std::string response;
    struct curl_slist* headers = nullptr;
    headers = curl_slist_append(headers, "X-API-Key: sk_your_key");
    headers = curl_slist_append(headers, "Content-Type: application/json");
    curl_easy_setopt(curl, CURLOPT_URL, "${BASE_URL}/api/links");
    curl_easy_setopt(curl, CURLOPT_HTTPHEADER, headers);
    curl_easy_setopt(curl, CURLOPT_POSTFIELDS, json);
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, write_cb);
    curl_easy_setopt(curl, CURLOPT_WRITEDATA, &response);
    curl_easy_perform(curl);
    curl_slist_free_all(headers);
    curl_easy_cleanup(curl);
}`,
    },
  },

  /* ── Get link ── */
  {
    method: 'GET',
    path: '/api/links/:id',
    description: 'Get a specific link by ID',
    longDescription:
      'Returns the full details of a single link, including click count and metadata. You can only retrieve links that belong to your account.',
    responses: [
      { code: 200, description: 'Link object' },
      { code: 401, description: 'Missing or invalid API key' },
      { code: 404, description: 'Link not found or does not belong to you' },
    ],
    examples: {
      curl: `curl -H "X-API-Key: sk_your_key" \\
  "${BASE_URL}/api/links/LINK_ID"`,
      js: `const res = await fetch('${BASE_URL}/api/links/LINK_ID', {
  headers: { 'X-API-Key': 'sk_your_key' },
});
const { data } = await res.json();
console.log(data);`,
      ts: `const res = await fetch(\`${BASE_URL}/api/links/\${linkId}\`, {
  headers: { 'X-API-Key': 'sk_your_key' },
});
if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
const { data } = await res.json();`,
      python: `import requests

link_id = 'LINK_ID'
res = requests.get(
    f'${BASE_URL}/api/links/{link_id}',
    headers={'X-API-Key': 'sk_your_key'},
)
res.raise_for_status()
print(res.json()['data'])`,
      go: `req, _ := http.NewRequest("GET", "${BASE_URL}/api/links/LINK_ID", nil)
req.Header.Set("X-API-Key", "sk_your_key")
resp, _ := http.DefaultClient.Do(req)
defer resp.Body.Close()
body, _ := io.ReadAll(resp.Body)
fmt.Println(string(body))`,
      java: `var request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/links/LINK_ID"))
    .header("X-API-Key", "sk_your_key")
    .GET().build();
var response = HttpClient.newHttpClient()
    .send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.body());`,
      csharp: `client.DefaultRequestHeaders.Add("X-API-Key", "sk_your_key");
var response = await client.GetAsync("${BASE_URL}/api/links/LINK_ID");
Console.WriteLine(await response.Content.ReadAsStringAsync());`,
      rust: `let res = client.get("${BASE_URL}/api/links/LINK_ID")
    .header("X-API-Key", "sk_your_key")
    .send().await?.text().await?;
println!("{}", res);`,
      php: `$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL            => '${BASE_URL}/api/links/LINK_ID',
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER     => ['X-API-Key: sk_your_key'],
]);
echo curl_exec($ch);
curl_close($ch);`,
      ruby: `uri = URI('${BASE_URL}/api/links/LINK_ID')
req = Net::HTTP::Get.new(uri, 'X-API-Key' => 'sk_your_key')
res = Net::HTTP.start(uri.host, uri.port, use_ssl: true) { |h| h.request(req) }
puts JSON.parse(res.body)['data'].inspect`,
      swift: `var request = URLRequest(url: URL(string: "${BASE_URL}/api/links/LINK_ID")!)
request.setValue("sk_your_key", forHTTPHeaderField: "X-API-Key")
let (data, _) = try await URLSession.shared.data(for: request)
let json = try JSONSerialization.jsonObject(with: data)
print(json)`,
      kotlin: `val request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/links/LINK_ID"))
    .header("X-API-Key", "sk_your_key")
    .GET().build()
println(HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString()).body())`,
      dart: `final res = await http.get(
  Uri.parse('${BASE_URL}/api/links/LINK_ID'),
  headers: {'X-API-Key': 'sk_your_key'},
);
print(jsonDecode(res.body)['data']);`,
      cpp: `curl_easy_setopt(curl, CURLOPT_URL, "${BASE_URL}/api/links/LINK_ID");
// ...same header setup as List Links`,
    },
  },

  /* ── Update link ── */
  {
    method: 'PATCH',
    path: '/api/links/:id',
    description: 'Update a link',
    longDescription: 'Updates one or more fields of an existing link. Only provide the fields you want to change.',
    body: [
      { name: 'originalUrl', type: 'string', required: false, description: 'New destination URL' },
      { name: 'title', type: 'string', required: false, description: 'New title' },
      { name: 'customAlias', type: 'string', required: false, description: 'New custom short code' },
      { name: 'expiresAt', type: 'string (ISO 8601) | null', required: false, description: 'Set or clear expiry date' },
      { name: 'password', type: 'string | null', required: false, description: 'Set or clear password' },
    ],
    responses: [
      { code: 200, description: 'Updated link object' },
      { code: 400, description: 'Validation error' },
      { code: 401, description: 'Missing or invalid API key' },
      { code: 404, description: 'Link not found' },
      { code: 409, description: 'Custom alias already taken' },
    ],
    examples: {
      curl: `curl -X PATCH \\
  -H "X-API-Key: sk_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{"title": "Updated Title", "originalUrl": "https://new-url.com"}' \\
  "${BASE_URL}/api/links/LINK_ID"`,
      js: `const res = await fetch('${BASE_URL}/api/links/LINK_ID', {
  method: 'PATCH',
  headers: { 'X-API-Key': 'sk_your_key', 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'Updated Title', originalUrl: 'https://new-url.com' }),
});
const { data } = await res.json();`,
      ts: `const res = await fetch(\`${BASE_URL}/api/links/\${linkId}\`, {
  method: 'PATCH',
  headers: { 'X-API-Key': 'sk_your_key', 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'Updated Title' }),
});`,
      python: `res = requests.patch(
    f'${BASE_URL}/api/links/{link_id}',
    headers={'X-API-Key': 'sk_your_key'},
    json={'title': 'Updated Title', 'originalUrl': 'https://new-url.com'},
)
print(res.json()['data'])`,
      go: `body, _ := json.Marshal(map[string]string{"title": "Updated Title"})
req, _ := http.NewRequest("PATCH", "${BASE_URL}/api/links/LINK_ID", bytes.NewBuffer(body))
req.Header.Set("X-API-Key", "sk_your_key")
req.Header.Set("Content-Type", "application/json")
resp, _ := http.DefaultClient.Do(req)`,
      java: `var body = """{"title":"Updated Title"}""";
var request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/links/LINK_ID"))
    .header("X-API-Key", "sk_your_key")
    .header("Content-Type", "application/json")
    .method("PATCH", HttpRequest.BodyPublishers.ofString(body))
    .build();`,
      csharp: `var content = new StringContent("{\"title\":\"Updated Title\"}",
    System.Text.Encoding.UTF8, "application/json");
client.DefaultRequestHeaders.Add("X-API-Key", "sk_your_key");
var res = await client.PatchAsync("${BASE_URL}/api/links/LINK_ID", content);`,
      rust: `client.patch("${BASE_URL}/api/links/LINK_ID")
    .header("X-API-Key", "sk_your_key")
    .json(&json!({"title": "Updated Title"}))
    .send().await?;`,
      php: `curl_setopt_array($ch, [
    CURLOPT_URL            => '${BASE_URL}/api/links/LINK_ID',
    CURLOPT_CUSTOMREQUEST  => 'PATCH',
    CURLOPT_POSTFIELDS     => json_encode(['title' => 'Updated Title']),
    CURLOPT_HTTPHEADER     => ['X-API-Key: sk_your_key', 'Content-Type: application/json'],
    CURLOPT_RETURNTRANSFER => true,
]);`,
      ruby: `req = Net::HTTP::Patch.new(uri, 'Content-Type' => 'application/json', 'X-API-Key' => 'sk_your_key')
req.body = JSON.generate(title: 'Updated Title')`,
      swift: `request.httpMethod = "PATCH"
request.setValue("application/json", forHTTPHeaderField: "Content-Type")
request.httpBody = try JSONSerialization.data(withJSONObject: ["title": "Updated Title"])`,
      kotlin: `val body = """{"title":"Updated Title"}"""
val request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/links/LINK_ID"))
    .header("X-API-Key", "sk_your_key")
    .header("Content-Type", "application/json")
    .method("PATCH", HttpRequest.BodyPublishers.ofString(body))
    .build()`,
      dart: `await http.patch(
  Uri.parse('${BASE_URL}/api/links/LINK_ID'),
  headers: {'X-API-Key': 'sk_your_key', 'Content-Type': 'application/json'},
  body: jsonEncode({'title': 'Updated Title'}),
);`,
      cpp: `const char* patch_data = R"({"title":"Updated Title"})";
curl_easy_setopt(curl, CURLOPT_CUSTOMREQUEST, "PATCH");
curl_easy_setopt(curl, CURLOPT_POSTFIELDS, patch_data);`,
    },
  },

  /* ── Delete link ── */
  {
    method: 'DELETE',
    path: '/api/links/:id',
    description: 'Delete a link permanently',
    longDescription:
      'Permanently deletes a link and all its associated analytics data. This action is irreversible.',
    responses: [
      { code: 200, description: 'Link deleted successfully' },
      { code: 401, description: 'Missing or invalid API key' },
      { code: 404, description: 'Link not found' },
    ],
    examples: {
      curl: `curl -X DELETE \\
  -H "X-API-Key: sk_your_key" \\
  "${BASE_URL}/api/links/LINK_ID"`,
      js: `const res = await fetch('${BASE_URL}/api/links/LINK_ID', {
  method: 'DELETE',
  headers: { 'X-API-Key': 'sk_your_key' },
});
if (res.ok) console.log('Deleted');`,
      ts: `const res = await fetch(\`${BASE_URL}/api/links/\${linkId}\`, {
  method: 'DELETE',
  headers: { 'X-API-Key': 'sk_your_key' },
});
if (!res.ok) throw new Error(\`Delete failed: \${res.status}\`);`,
      python: `res = requests.delete(
    f'${BASE_URL}/api/links/{link_id}',
    headers={'X-API-Key': 'sk_your_key'},
)
res.raise_for_status()
print('Deleted')`,
      go: `req, _ := http.NewRequest("DELETE", "${BASE_URL}/api/links/LINK_ID", nil)
req.Header.Set("X-API-Key", "sk_your_key")
http.DefaultClient.Do(req)`,
      java: `var request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/links/LINK_ID"))
    .header("X-API-Key", "sk_your_key")
    .DELETE().build();
HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());`,
      csharp: `client.DefaultRequestHeaders.Add("X-API-Key", "sk_your_key");
await client.DeleteAsync("${BASE_URL}/api/links/LINK_ID");`,
      rust: `client.delete("${BASE_URL}/api/links/LINK_ID")
    .header("X-API-Key", "sk_your_key")
    .send().await?;`,
      php: `curl_setopt_array($ch, [
    CURLOPT_URL           => '${BASE_URL}/api/links/LINK_ID',
    CURLOPT_CUSTOMREQUEST => 'DELETE',
    CURLOPT_HTTPHEADER    => ['X-API-Key: sk_your_key'],
    CURLOPT_RETURNTRANSFER => true,
]);
curl_exec($ch);`,
      ruby: `req = Net::HTTP::Delete.new(uri, 'X-API-Key' => 'sk_your_key')`,
      swift: `var request = URLRequest(url: URL(string: "${BASE_URL}/api/links/LINK_ID")!)
request.httpMethod = "DELETE"
request.setValue("sk_your_key", forHTTPHeaderField: "X-API-Key")
let (_, _) = try await URLSession.shared.data(for: request)`,
      kotlin: `val request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/links/LINK_ID"))
    .header("X-API-Key", "sk_your_key")
    .DELETE().build()
HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString())`,
      dart: `await http.delete(
  Uri.parse('${BASE_URL}/api/links/LINK_ID'),
  headers: {'X-API-Key': 'sk_your_key'},
);`,
      cpp: `curl_easy_setopt(curl, CURLOPT_URL, "${BASE_URL}/api/links/LINK_ID");
curl_easy_setopt(curl, CURLOPT_CUSTOMREQUEST, "DELETE");`,
    },
  },

  /* ── Analytics ── */
  {
    method: 'GET',
    path: '/api/analytics/me',
    description: 'Get your account-wide analytics',
    longDescription:
      'Returns aggregated analytics for all links in your account. Includes daily click counts, top devices, browsers, and countries for the requested time range.',
    params: [
      { name: 'days', type: 'integer', default: '30', description: 'Time range in days (1–365)' },
    ],
    responses: [
      { code: 200, description: 'Analytics data object' },
      { code: 401, description: 'Missing or invalid API key' },
    ],
    examples: {
      curl: `curl -H "X-API-Key: sk_your_key" \\
  "${BASE_URL}/api/analytics/me?days=30"`,
      js: `const res = await fetch('${BASE_URL}/api/analytics/me?days=30', {
  headers: { 'X-API-Key': 'sk_your_key' },
});
const { data } = await res.json();
console.log('Total clicks:', data.totalClicks);
console.log('Daily breakdown:', data.dailyClicks);
console.log('Top countries:', data.topCountries);`,
      ts: `interface AnalyticsData {
  totalClicks: number;
  uniqueClicks: number;
  dailyClicks: { date: string; clicks: number }[];
  topCountries: { country: string; clicks: number }[];
  topDevices: { device: string; clicks: number }[];
  topBrowsers: { browser: string; clicks: number }[];
}

const res = await fetch('${BASE_URL}/api/analytics/me?days=30', {
  headers: { 'X-API-Key': 'sk_your_key' },
});
const { data }: { data: AnalyticsData } = await res.json();`,
      python: `res = requests.get(
    '${BASE_URL}/api/analytics/me',
    params={'days': 30},
    headers={'X-API-Key': 'sk_your_key'},
)
data = res.json()['data']
print('Total clicks:', data['totalClicks'])
for day in data['dailyClicks']:
    print(f"  {day['date']}: {day['clicks']}")`,
      go: `req, _ := http.NewRequest("GET", "${BASE_URL}/api/analytics/me?days=30", nil)
req.Header.Set("X-API-Key", "sk_your_key")
resp, _ := http.DefaultClient.Do(req)
defer resp.Body.Close()
body, _ := io.ReadAll(resp.Body)
fmt.Println(string(body))`,
      java: `var request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/analytics/me?days=30"))
    .header("X-API-Key", "sk_your_key")
    .GET().build();
var response = HttpClient.newHttpClient()
    .send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.body());`,
      csharp: `client.DefaultRequestHeaders.Add("X-API-Key", "sk_your_key");
var res = await client.GetAsync("${BASE_URL}/api/analytics/me?days=30");
Console.WriteLine(await res.Content.ReadAsStringAsync());`,
      rust: `let res = client.get("${BASE_URL}/api/analytics/me")
    .query(&[("days", "30")])
    .header("X-API-Key", "sk_your_key")
    .send().await?
    .text().await?;
println!("{}", res);`,
      php: `$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL            => '${BASE_URL}/api/analytics/me?days=30',
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER     => ['X-API-Key: sk_your_key'],
]);
$response = curl_exec($ch);
curl_close($ch);
$data = json_decode($response, true)['data'];
echo 'Total clicks: ' . $data['totalClicks'] . PHP_EOL;`,
      ruby: `uri = URI('${BASE_URL}/api/analytics/me')
uri.query = URI.encode_www_form(days: 30)
req = Net::HTTP::Get.new(uri, 'X-API-Key' => 'sk_your_key')
res = Net::HTTP.start(uri.host, uri.port, use_ssl: true) { |h| h.request(req) }
data = JSON.parse(res.body)['data']
puts "Total clicks: #{data['totalClicks']}"`,
      swift: `var components = URLComponents(string: "${BASE_URL}/api/analytics/me")!
components.queryItems = [URLQueryItem(name: "days", value: "30")]
var request = URLRequest(url: components.url!)
request.setValue("sk_your_key", forHTTPHeaderField: "X-API-Key")
let (data, _) = try await URLSession.shared.data(for: request)
let json = try JSONSerialization.jsonObject(with: data) as! [String: Any]
print((json["data"] as! [String: Any])["totalClicks"] as Any)`,
      kotlin: `val request = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/analytics/me?days=30"))
    .header("X-API-Key", "sk_your_key")
    .GET().build()
println(HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString()).body())`,
      dart: `final response = await http.get(
  Uri.parse('${BASE_URL}/api/analytics/me?days=30'),
  headers: {'X-API-Key': 'sk_your_key'},
);
final data = jsonDecode(response.body)['data'];
print('Total clicks: \${data["totalClicks"]}');`,
      cpp: `curl_easy_setopt(curl, CURLOPT_URL, "${BASE_URL}/api/analytics/me?days=30");
// ...same header setup`,
    },
  },

  /* ── Link analytics ── */
  {
    method: 'GET',
    path: '/api/analytics/:linkId',
    description: 'Get analytics for a specific link',
    longDescription:
      'Returns per-link analytics: daily clicks, unique visitors, referrers, devices, browsers, and countries for the given time range.',
    params: [
      { name: 'days', type: 'integer', default: '30', description: 'Time range in days (1–365)' },
    ],
    responses: [
      { code: 200, description: 'Link analytics object' },
      { code: 401, description: 'Missing or invalid API key' },
      { code: 404, description: 'Link not found' },
    ],
    examples: {
      curl: `curl -H "X-API-Key: sk_your_key" \\
  "${BASE_URL}/api/analytics/LINK_ID?days=7"`,
      js: `const res = await fetch('${BASE_URL}/api/analytics/LINK_ID?days=7', {
  headers: { 'X-API-Key': 'sk_your_key' },
});
const { data } = await res.json();
console.log(data);`,
      ts: `const res = await fetch(\`${BASE_URL}/api/analytics/\${linkId}?days=7\`, {
  headers: { 'X-API-Key': 'sk_your_key' },
});
const { data } = await res.json();`,
      python: `res = requests.get(
    f'${BASE_URL}/api/analytics/{link_id}',
    params={'days': 7},
    headers={'X-API-Key': 'sk_your_key'},
)
print(res.json()['data'])`,
      go: `req, _ := http.NewRequest("GET", "${BASE_URL}/api/analytics/LINK_ID?days=7", nil)
req.Header.Set("X-API-Key", "sk_your_key")
resp, _ := http.DefaultClient.Do(req)`,
      java: `var req = HttpRequest.newBuilder()
    .uri(URI.create("${BASE_URL}/api/analytics/LINK_ID?days=7"))
    .header("X-API-Key", "sk_your_key").GET().build();`,
      csharp: `var res = await client.GetAsync("${BASE_URL}/api/analytics/LINK_ID?days=7");`,
      rust: `let res = client.get("${BASE_URL}/api/analytics/LINK_ID")
    .query(&[("days", "7")])
    .header("X-API-Key", "sk_your_key")
    .send().await?;`,
      php: `// Replace LINK_ID with your link's ID
$url = '${BASE_URL}/api/analytics/LINK_ID?days=7';`,
      ruby: `uri = URI("${BASE_URL}/api/analytics/LINK_ID?days=7")`,
      swift: `let url = URL(string: "${BASE_URL}/api/analytics/LINK_ID?days=7")!`,
      kotlin: `URI.create("${BASE_URL}/api/analytics/LINK_ID?days=7")`,
      dart: `Uri.parse('${BASE_URL}/api/analytics/LINK_ID?days=7')`,
      cpp: `"${BASE_URL}/api/analytics/LINK_ID?days=7"`,
    },
  },
];

/* ── Component ──────────────────────────────────────────────── */
export default function ApiDocsPage() {
  const [activeLang, setActiveLang] = useState<Lang>('curl');
  const [expanded, setExpanded] = useState<number | null>(0);
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (text: string, key: string) => {
    await copyToClipboard(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl">
      {/* Header */}
      <div className="flex items-start gap-4 flex-wrap">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <Link
              href="/developer-settings"
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-2xl font-bold flex items-center gap-3">
              <BookOpen className="w-6 h-6 text-indigo-400" />
              API Documentation
            </h1>
          </div>
          <p className="text-slate-400 text-sm ml-10">
            REST API reference — base URL:{' '}
            <code className="text-indigo-300 font-mono bg-indigo-500/10 px-1.5 py-0.5 rounded text-xs">
              {BASE_URL}
            </code>
          </p>
        </div>
      </div>

      {/* Quick info cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: Shield, label: 'Auth', value: 'X-API-Key header', color: '#6366f1' },
          { icon: Zap, label: 'Rate limit', value: '100 / 15 min', color: '#10b981' },
          { icon: Globe, label: 'Format', value: 'JSON', color: '#f59e0b' },
          { icon: Code2, label: 'Version', value: 'v1 (stable)', color: '#ec4899' },
        ].map((item) => (
          <div key={item.label} className="card p-4 flex items-center gap-3">
            <item.icon className="w-4 h-4 flex-shrink-0" style={{ color: item.color }} />
            <div className="min-w-0">
              <p className="text-xs text-slate-500">{item.label}</p>
              <p className="text-xs font-semibold truncate">{item.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Auth explanation */}
      <div className="card space-y-3">
        <h2 className="font-semibold flex items-center gap-2 text-sm">
          <Shield className="w-4 h-4 text-slate-400" /> Authentication
        </h2>
        <p className="text-sm text-slate-300">
          Every request must include your API key in the{' '}
          <code className="text-indigo-300 font-mono bg-indigo-500/10 px-1.5 py-0.5 rounded">X-API-Key</code>{' '}
          header. Keys start with <code className="font-mono text-slate-300">sk_</code>.
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          <div
            className="rounded-xl overflow-hidden"
            style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <p className="px-3 py-1.5 text-xs text-slate-500 border-b border-white/5">Header (recommended)</p>
            <pre className="px-3 py-2 text-xs text-emerald-300 font-mono">X-API-Key: sk_your_key</pre>
          </div>
          <div
            className="rounded-xl overflow-hidden"
            style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <p className="px-3 py-1.5 text-xs text-slate-500 border-b border-white/5">Query param (fallback)</p>
            <pre className="px-3 py-2 text-xs text-emerald-300 font-mono">?api_key=sk_your_key</pre>
          </div>
        </div>

        {/* Error codes */}
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wide mb-2">Common HTTP status codes</p>
          <div className="grid sm:grid-cols-2 gap-1.5">
            {[
              { code: '200 OK', desc: 'Request successful' },
              { code: '201 Created', desc: 'Resource created' },
              { code: '400 Bad Request', desc: 'Validation error — check request body' },
              { code: '401 Unauthorized', desc: 'Missing or invalid API key' },
              { code: '404 Not Found', desc: 'Resource not found or not yours' },
              { code: '409 Conflict', desc: 'Duplicate value (e.g. alias taken)' },
              { code: '429 Too Many Requests', desc: 'Rate limit exceeded — wait 15 min' },
              { code: '500 Server Error', desc: 'Internal error — try again' },
            ].map(({ code, desc }) => (
              <div key={code} className="flex items-start gap-2 text-xs">
                <code className="text-indigo-300 font-mono flex-shrink-0 w-36">{code}</code>
                <span className="text-slate-400">{desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Language selector */}
      <div>
        <p className="text-xs text-slate-500 mb-2">Select language for all examples:</p>
        <div className="flex flex-wrap gap-1.5">
          {LANGS.map((l) => (
            <button
              key={l.id}
              onClick={() => setActiveLang(l.id)}
              className="px-2.5 py-1 rounded-lg text-xs font-medium transition-all"
              style={
                activeLang === l.id
                  ? { background: 'rgba(99,102,241,0.2)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.35)' }
                  : { background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.06)' }
              }
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Endpoints */}
      <div className="space-y-2">
        {endpoints.map((ep, idx) => {
          const code = ep.examples[activeLang] ?? ep.examples.curl ?? '';
          const copyKey = `${idx}-${activeLang}`;
          const isOpen = expanded === idx;

          return (
            <div
              key={idx}
              className="rounded-xl overflow-hidden"
              style={{ border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}
            >
              {/* Header row */}
              <button
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition-colors"
                onClick={() => setExpanded(isOpen ? null : idx)}
              >
                <span
                  className="text-xs font-bold font-mono px-2 py-0.5 rounded flex-shrink-0"
                  style={{
                    color: methodColors[ep.method] || '#fff',
                    background: `${methodColors[ep.method]}20`,
                  }}
                >
                  {ep.method}
                </span>
                <code className="text-sm text-slate-200 font-mono flex-1 text-left">{ep.path}</code>
                <span className="text-xs text-slate-500 hidden sm:block flex-shrink-0">{ep.description}</span>
                <ChevronRight
                  className={`w-4 h-4 text-slate-500 flex-shrink-0 transition-transform ${isOpen ? 'rotate-90' : ''}`}
                />
              </button>

              {/* Expanded body */}
              {isOpen && (
                <div className="border-t border-white/5 px-4 pb-5 space-y-4">
                  {/* Long description */}
                  {ep.longDescription && (
                    <p className="text-sm text-slate-400 mt-3">{ep.longDescription}</p>
                  )}

                  {/* Query params */}
                  {ep.params && ep.params.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide mb-2 mt-3">Query Parameters</p>
                      <div className="space-y-1.5">
                        {ep.params.map((p) => (
                          <div key={p.name} className="flex items-start gap-3 text-xs">
                            <code className="text-indigo-300 font-mono w-28 flex-shrink-0">{p.name}</code>
                            <span className="text-slate-500 w-24 flex-shrink-0">
                              {p.type}
                              {p.default && <span className="text-slate-600"> = {p.default}</span>}
                            </span>
                            <span className="text-slate-400">{p.description}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Body */}
                  {ep.body && ep.body.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide mb-2 mt-3">Request Body (JSON)</p>
                      <div className="space-y-1.5">
                        {ep.body.map((b) => (
                          <div key={b.name} className="flex items-start gap-3 text-xs">
                            <code className="text-indigo-300 font-mono w-28 flex-shrink-0">{b.name}</code>
                            <span className="text-slate-500 w-24 flex-shrink-0">{b.type}</span>
                            <span
                              className="w-14 flex-shrink-0 font-medium"
                              style={{ color: b.required ? '#10b981' : '#64748b' }}
                            >
                              {b.required ? 'required' : 'optional'}
                            </span>
                            <span className="text-slate-400">{b.description}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Responses */}
                  {ep.responses && ep.responses.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide mb-2 mt-3">Response Codes</p>
                      <div className="space-y-1">
                        {ep.responses.map((r) => (
                          <div key={r.code} className="flex items-center gap-3 text-xs">
                            <span
                              className="font-mono font-bold w-10 flex-shrink-0"
                              style={{ color: r.code < 300 ? '#10b981' : r.code < 500 ? '#f59e0b' : '#ef4444' }}
                            >
                              {r.code}
                            </span>
                            <span className="text-slate-400">{r.description}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Code example */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5 mt-3">
                      <p className="text-xs text-slate-500 uppercase tracking-wide">
                        {LANGS.find((l) => l.id === activeLang)?.label ?? 'Example'}
                      </p>
                      <button
                        onClick={() => copy(code, copyKey)}
                        className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors"
                      >
                        {copied === copyKey ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copied === copyKey ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <pre
                      className="text-xs text-slate-300 font-mono p-4 rounded-xl overflow-x-auto leading-relaxed"
                      style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.06)' }}
                    >
                      {code}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Rate limit explanation */}
      <div className="card space-y-2" style={{ border: '1px solid rgba(245,158,11,0.2)', background: 'rgba(245,158,11,0.04)' }}>
        <p className="font-semibold text-sm flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" /> Rate Limiting
        </p>
        <p className="text-sm text-slate-400">
          Requests are limited to <strong className="text-amber-300">100 requests per 15-minute window</strong> per API key.
          When exceeded, the API returns <code className="font-mono text-sm">429 Too Many Requests</code>.
          Wait until the window resets before retrying.
        </p>
        <div
          className="rounded-lg overflow-hidden"
          style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <pre className="px-3 py-2 text-xs font-mono text-amber-300">
            {`{
  "statusCode": 429,
  "message": "ThrottlerException: Too Many Requests"
}`}
          </pre>
        </div>
      </div>
    </div>
  );
}
