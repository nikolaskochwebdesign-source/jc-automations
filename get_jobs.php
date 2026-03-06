<?php
// 1. CORS-Header für die Sicherheit [cite: 2026-02-20]
header("Access-Control-Allow-Origin: *"); 
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

// 2. Preflight-Anfragen (OPTIONS) sofort abfangen [cite: 2026-02-20]
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit;
}

header("Content-Type: application/json; charset=UTF-8");

// 3. Datenbank-Zugangsdaten
$host = "localhost"; 
$db   = "u793440194_test"; 
$user = "u793440194_Nikolas"; 
$pass = "Hostinger#2026"; 

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Abfrage inklusive Auftraggeber und Filter auf aktive Jobs [cite: 2026-02-21]
    $stmt = $pdo->query("SELECT id, titel AS title, link, auftraggeber, active, datum_hinzugefuegt AS createdAt FROM test_db WHERE active = 1 ORDER BY datum_hinzugefuegt DESC");
    $jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode($jobs);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Datenbank-Fehler: " . $e->getMessage()]);
}
?>