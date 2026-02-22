<?php
// Erlaubt eurem React-Frontend den Zugriff (CORS)
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

// Deine Hostinger DB-Zugangsdaten
$host = "mysql-db"; // Meistens localhost bei Hostinger
$db   = "Plancraft"; 
$user = "root"; 
$pass = "jcmysqldatenbank"; 

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8", $user, $pass);
    // Wir holen id, titel, link und das Datum
    $stmt = $pdo->query("SELECT id, titel, link, datum_hinzugefuegt FROM Plancraft_aktuell ORDER BY datum_hinzugefuegt DESC");
    $jobs = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode($jobs);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Datenbankfehler: " . $e->getMessage()]);
}
?>
