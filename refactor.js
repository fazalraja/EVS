const fs = require('fs');
const path = require('path');

const scriptPath = path.join(__dirname, 'script.js');
let scriptContent = fs.readFileSync(scriptPath, 'utf8');

// Extract evsData object string
const evsDataStart = scriptContent.indexOf('const evsData = {');
const evsDataEnd = scriptContent.indexOf('};\n\n// 2. Synthesizer Sound Engine') + 1;

if (evsDataStart === -1 || evsDataEnd === 0) {
    console.error('Could not find evsData bounds.');
    process.exit(1);
}

const evsDataStr = scriptContent.substring(evsDataStart, evsDataEnd);

// Eval to get the object
let evsData;
eval(evsDataStr.replace('const evsData = ', 'evsData = '));

let newEvsDataCode = `// ==========================================================================
// 1. DATA MODELS (Class -> Chapter -> Video and Activities)
// ==========================================================================

class EVSVideo {
  constructor(title, path) {
    this.title = title || "🎬 Watch Animation Video";
    this.path = path;
  }
}

class EVSActivity {
  constructor(title, path) {
    this.title = title || "🧩 Play Quiz Activity";
    this.path = path;
  }
}

class EVSChapter {
  constructor(title, image, video, activity, subtitles = []) {
    this.title = title;
    this.image = image || "assets/images/chapter-body.svg";
    this.video = video; // EVSVideo instance
    this.activity = activity; // EVSActivity instance
    this.subtitles = subtitles;
  }
}

class EVSClass {
  constructor(name, chapters = []) {
    this.name = name;
    this.chapters = chapters;
  }
}

// ==========================================================================
// NOVA PUBLICATIONS - EVS CURRICULUM DATA BANK
// ==========================================================================
// This is the clean and simple static data bank for the entire website.
// It is structured logically as:
// Class -> Chapter -> Video and Activities
//
// You can easily add new classes, rename chapters, or update paths here!
const evsData = {\n`;

for (const [classKey, classObj] of Object.entries(evsData)) {
    const classNameMatch = classKey.match(/class(\d+)/);
    const className = classNameMatch ? 'Class ' + classNameMatch[1] : classKey;
    
    newEvsDataCode += '  "' + classKey + '": new EVSClass("' + className + '", [\n';
    
    for (const [chapterTitle, chapterObj] of Object.entries(classObj)) {
        newEvsDataCode += '    new EVSChapter(\n';
        newEvsDataCode += '      "' + chapterTitle + '",\n';
        newEvsDataCode += '      "' + chapterObj.image + '",\n';
        newEvsDataCode += '      new EVSVideo("' + chapterObj.video.title + '", "' + chapterObj.video.path + '"),\n';
        newEvsDataCode += '      new EVSActivity("' + chapterObj.activity.title + '", "' + chapterObj.activity.path + '"),\n';
        newEvsDataCode += '      [\n';
        chapterObj.subtitles.forEach((sub, i) => {
            newEvsDataCode += '        "' + sub + '"' + (i < chapterObj.subtitles.length - 1 ? ',' : '') + '\n';
        });
        newEvsDataCode += '      ]\n';
        newEvsDataCode += '    ),\n';
    }
    
    newEvsDataCode += '  ]),\n\n';
}

newEvsDataCode += '};\n';

// Replace evsData in scriptContent
let newScriptContent = scriptContent.substring(0, evsDataStart) + newEvsDataCode + scriptContent.substring(evsDataEnd);

// Also update renderChapters & openVideoPlayer
newScriptContent = newScriptContent.replace('const chapters = evsData[`class${classNum}`];', 'const evsClassObj = evsData[`class${classNum}`];\n    const chapters = evsClassObj.chapters;');
newScriptContent = newScriptContent.replace('classTitleDisplay.innerText = `Class ${classNum} Chapters 📖`;', 'classTitleDisplay.innerText = `${evsClassObj.name} Chapters 📖`;');

newScriptContent = newScriptContent.replace('<button class="btn-item-link btn-item-video">\n                <span>🎬 Watch Animation Video</span>', '<button class="btn-item-link btn-item-video">\n                <span>${chapter.video.title}</span>');
newScriptContent = newScriptContent.replace('<a href="${chapter.activityPath}" class="btn-item-link btn-item-activity">\n                <span>🧩 Play Quiz Activity</span>', '<a href="${chapter.activity.path}" class="btn-item-link btn-item-activity">\n                <span>${chapter.activity.title}</span>');

newScriptContent = newScriptContent.replace(/chapter\.videoPath/g, 'chapter.video.path');
newScriptContent = newScriptContent.replace(/chapter\.activityPath/g, 'chapter.activity.path');

fs.writeFileSync(scriptPath, newScriptContent);
console.log('Successfully refactored script.js');
