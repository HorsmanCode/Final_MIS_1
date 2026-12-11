// Every question, tip and source on the site lives here. Edit this file to change the quiz.
//   meaning  - what the category covers, shown in the opening
//   short    - label on the tree
//   tip      - advice shown when someone answers No
//   evidence - what the study found, in plain words
//   limits   - what the study does NOT prove
const CATEGORIES = [
  {
    name: "Physical",
    meaning: "The spaces you live and work in.",
    questions: [
      {
        short: "Dedicated spot",
        text: "Do you have a set place you use for working on your goals?",
        tip: "Pick one spot, such as a certain desk, and only work on your goal there. Before you start, remove one thing that tempts you.",
        evidence: "Students randomly assigned to change their surroundings to remove temptation were more likely to meet their academic goals that week than students who relied on willpower or used no strategy (high school study).",
        limits: "It tested changing your surroundings in general, not having one set place.",
        source: "Duckworth et al. (2016), Journal of Educational Psychology",
        url: "https://doi.org/10.1037/edu0000062"
      },
      {
        short: "Clear space",
        text: "Is the space where you work mostly clear of things you don't need?",
        tip: "Take two minutes before you start to clear everything out of sight except what this task needs.",
        evidence: "Objects in view compete for the brain's limited visual processing, and it takes attention to filter them out.",
        limits: "This was a brain-imaging experiment using simple images, not real messy desks.",
        source: "McMains & Kastner (2011), Journal of Neuroscience",
        url: "https://doi.org/10.1523/JNEUROSCI.3766-10.2011"
      },
      {
        short: "Daylight",
        text: "Do you get daylight where you spend most of your day?",
        tip: "Move your seat near a window, or do one regular task outside, such as a morning walk.",
        evidence: "Office workers with windows slept longer and reported more energy than workers without them.",
        limits: "A small pilot study of 49 workers. It shows a link, not proof of cause.",
        source: "Boubekri et al. (2014), Journal of Clinical Sleep Medicine",
        url: "https://doi.org/10.5664/jcsm.3780"
      }
    ]
  },
  {
    name: "Social",
    meaning: "The people you spend time with.",
    questions: [
      {
        short: "Role models",
        text: "Do the people around you have qualities you want to develop?",
        tip: "Choose one person who already does what you're working toward, and plan one regular thing together, such as a weekly study session.",
        evidence: "When college freshmen were assigned roommates at random, their roommate's grades affected their own.",
        limits: "One college. Roommates affected grades and joining fraternities, but not choice of major.",
        source: "Sacerdote (2001), Quarterly Journal of Economics",
        url: "https://doi.org/10.1162/00335530151144131"
      },
      {
        short: "Understood",
        text: "Do you feel understood by the people around you?",
        tip: "Tell one person you trust what you're working toward and why it matters to you. Then ask about their goal.",
        evidence: "A review of the research concludes that feeling understood matters for both relationships and personal well-being.",
        limits: "It's about well-being. It doesn't measure whether people reach their goals.",
        source: "Reis et al. (2017), Social and Personality Psychology Compass",
        url: "https://doi.org/10.1111/spc3.12308"
      },
      {
        short: "Check-ins",
        text: "Does someone know your goal and ask how it's going?",
        tip: "Ask a friend to check in once a week, and send them one sentence on what you got done.",
        evidence: "Across 138 experiments, tracking progress helped people reach goals. It helped more when progress was shared or written down.",
        limits: "Sharing was compared across studies, so other differences between them may play a part.",
        source: "Harkin et al. (2016), Psychological Bulletin",
        url: "https://doi.org/10.1037/bul0000025"
      }
    ]
  },
  {
    name: "Routine",
    meaning: "The habits that shape your day.",
    questions: [
      {
        short: "Steady sleep",
        text: "Do you go to bed and wake up at about the same time most days?",
        tip: "Set one wake-up time for all seven days and keep to it for a week before changing anything else.",
        evidence: "Among 61 college students tracked for 30 days, those with more regular sleep had better grades.",
        limits: "A link, not proof of cause. Other habits could explain part of it.",
        source: "Phillips et al. (2017), Scientific Reports",
        url: "https://doi.org/10.1038/s41598-017-03171-4"
      },
      {
        short: "Set time",
        text: "Do you work on your goal at a regular time or after a regular event?",
        tip: "Attach it to something you already do: “After breakfast, I work on it for 10 minutes.” If you miss a day, carry on the next one.",
        evidence: "Repeating an action in the same situation made it more automatic. Missing one day did not derail the habit.",
        limits: "Time needed varied widely, from 18 to 254 days. It studied eating, drinking and exercise.",
        source: "Lally et al. (2010), European Journal of Social Psychology",
        url: "https://doi.org/10.1002/ejsp.674"
      },
      {
        short: "If-then plan",
        text: "Do you have a plan for what you'll do when something gets in the way?",
        tip: "Finish this sentence and write it down: “If ____ gets in my way, then I will ____.”",
        evidence: "Across 94 tests, if-then plans had a medium-to-large positive effect on reaching goals.",
        limits: "An average across many kinds of goals. Results vary by person and goal.",
        source: "Gollwitzer & Sheeran (2006), Advances in Experimental Social Psychology",
        url: "https://doi.org/10.1016/S0065-2601(06)38002-1"
      }
    ]
  },
  {
    name: "Mental",
    meaning: "What you give your focus to.",
    questions: [
      {
        short: "Quiet phone",
        text: "Are your phone notifications off when you need to focus?",
        tip: "Turn on Do Not Disturb before you start, and let calls through only from people who may really need you.",
        evidence: "Just receiving a notification hurt performance on an attention task, even when people didn't pick up the phone.",
        limits: "A lab task. Studies disagree on whether a silent phone nearby also hurts focus.",
        source: "Stothart et al. (2015), Journal of Experimental Psychology: HPP",
        url: "https://doi.org/10.1037/xhp0000100"
      },
      {
        short: "Real breaks",
        text: "Do you take short breaks before you feel worn out?",
        tip: "Schedule a short break away from your work. After something really draining, take more than 10 minutes.",
        evidence: "Across 22 study samples, short breaks slightly increased energy and reduced fatigue.",
        limits: "Short breaks did not clearly improve overall performance.",
        source: "Albulescu et al. (2022), PLOS ONE",
        url: "https://doi.org/10.1371/journal.pone.0272460"
      },
      {
        short: "Track progress",
        text: "Can you easily see how much progress you've made on your goal?",
        tip: "Put a paper calendar where you'll see it, and mark each day you work on your goal.",
        evidence: "Prompting people to monitor progress improved goal success, and more so when they physically recorded it.",
        limits: "A modest average effect. Tracking helps, but doesn't guarantee success.",
        source: "Harkin et al. (2016), Psychological Bulletin",
        url: "https://doi.org/10.1037/bul0000025"
      }
    ]
  },
  {
    name: "Resources",
    meaning: "The tools you have access to.",
    questions: [
      {
        short: "Where to get help",
        text: "When you get stuck, do you know where to go for help, and use it?",
        tip: "Find one place now, such as office hours, a tutoring center or a coach. Ask them to help you understand it, not to do it for you.",
        evidence: "Across 108 studies of college students, seeking help to understand went with better grades. Getting others to do the work went with worse ones.",
        limits: "A small-to-moderate link, not proof of cause.",
        source: "Fong et al. (2023), Journal of Educational Psychology",
        url: "https://doi.org/10.1037/edu0000725"
      },
      {
        short: "Mentor",
        text: "Do you have a mentor or someone more experienced to learn from?",
        tip: "Ask someone one step ahead of you for 15 minutes, and bring one specific question.",
        evidence: "A review across youth, school and workplace mentoring linked having a mentor to better motivation and career outcomes.",
        limits: "The effects were generally small, and show a link rather than cause.",
        source: "Eby et al. (2008), Journal of Vocational Behavior",
        url: "https://doi.org/10.1016/j.jvb.2007.04.005"
      },
      {
        short: "Money worries",
        text: "Can you usually focus on your goal without money worries getting in the way?",
        tip: "Choose one free resource to look into this week: your library, a financial aid office or a community program.",
        evidence: "Thinking about money problems lowered mental performance for people with low incomes. Farmers scored lower before harvest, when money was tight.",
        limits: "Studied shoppers and farmers, not young adults, and other researchers have debated the findings.",
        source: "Mani et al. (2013), Science",
        url: "https://doi.org/10.1126/science.1238041"
      }
    ]
  }
];
