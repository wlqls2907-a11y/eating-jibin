/**
 * 네이버 지역 검색 API 프록시 (CORS 회피용)
 * 사용법: NAVER_SEARCH_CLIENT_ID=xxx NAVER_SEARCH_CLIENT_SECRET=yyy node search-proxy.js
 * 브라우저에서 http://localhost:3001/search?query=음식점&display=10 으로 요청하고,
 * config.js 의 NAVER_SEARCH_PROXY_URL 을 "http://localhost:3001/search" 로 설정하세요.
 */
var http = require("http");
var https = require("https");

var PORT = parseInt(process.env.PORT || "3001", 10);
var CLIENT_ID = process.env.NAVER_SEARCH_CLIENT_ID || "";
var CLIENT_SECRET = process.env.NAVER_SEARCH_CLIENT_SECRET || "";

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("NAVER_SEARCH_CLIENT_ID 와 NAVER_SEARCH_CLIENT_SECRET 환경 변수를 설정하세요.");
  process.exit(1);
}

var server = http.createServer(function (req, res) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  if (req.method !== "GET" || req.url.indexOf("/search") !== 0) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not Found");
    return;
  }

  var q = req.url.indexOf("?") >= 0 ? req.url.slice(req.url.indexOf("?")) : "";
  var path = "/v1/search/local.json" + q;
  var options = {
    hostname: "openapi.naver.com",
    path: path,
    method: "GET",
    headers: {
      "X-Naver-Client-Id": CLIENT_ID,
      "X-Naver-Client-Secret": CLIENT_SECRET
    }
  };

  https.get(options, function (proxyRes) {
    var chunks = [];
    proxyRes.on("data", function (chunk) { chunks.push(chunk); });
    proxyRes.on("end", function () {
      var body = Buffer.concat(chunks).toString();
      res.writeHead(proxyRes.statusCode || 200, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*"
      });
      res.end(body);
    });
  }).on("error", function (err) {
    res.writeHead(502, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Proxy error" }));
  });
});

server.listen(PORT, function () {
  console.log("Naver search proxy: http://localhost:" + PORT + "/search");
});
