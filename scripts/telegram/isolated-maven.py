"""Prepare an ignored Maven build directory, avoiding IDE incremental class output races."""
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
BACKEND = ROOT / "apps/backend"
CACHE = ROOT / ".cache/telegram-v7.1/maven"
NS = "http://maven.apache.org/POM/4.0.0"
ET.register_namespace("", NS)
tree = ET.parse(BACKEND / "pom.xml")
project = tree.getroot()
build = project.find(f"{{{NS}}}build")
for name, path in [("directory", CACHE / "target"), ("sourceDirectory", BACKEND / "src/main/java"),
                   ("testSourceDirectory", BACKEND / "src/test/java")]:
    ET.SubElement(build, f"{{{NS}}}{name}").text = path.as_posix()
for collection, item, path in [("resources", "resource", "src/main/resources"),
                                ("testResources", "testResource", "src/test/resources")]:
    parent = ET.SubElement(build, f"{{{NS}}}{collection}")
    resource = ET.SubElement(parent, f"{{{NS}}}{item}")
    ET.SubElement(resource, f"{{{NS}}}directory").text = (BACKEND / path).as_posix()
# Existing fixture/checksum/contract tests resolve repository files relative to the
# backend working directory. Isolate compiled output without changing that contract.
plugins = build.find(f"{{{NS}}}plugins")
surefire = ET.SubElement(plugins, f"{{{NS}}}plugin")
ET.SubElement(surefire, f"{{{NS}}}groupId").text = "org.apache.maven.plugins"
ET.SubElement(surefire, f"{{{NS}}}artifactId").text = "maven-surefire-plugin"
configuration = ET.SubElement(surefire, f"{{{NS}}}configuration")
ET.SubElement(configuration, f"{{{NS}}}workingDirectory").text = BACKEND.as_posix()
CACHE.mkdir(parents=True, exist_ok=True)
tree.write(CACHE / "pom.xml", encoding="utf-8", xml_declaration=True)
print("Isolated Maven descriptor prepared; canonical pom.xml unchanged")
