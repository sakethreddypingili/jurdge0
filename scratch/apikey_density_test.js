const { performance } = require('perf_hooks');

const BASE_URL = 'http://129.225.66.130/api/v1';
const API_KEY = 'jc_live_e2ea1906fe615600bd358bda7c854ec9824cf6f437402a2d';

// High performance C++ harness running `qCount` distinct problems, each evaluating `tcPerQ` test cases
function generateMultiQuestionHarnessCpp(qCount, tcPerQ = 25) {
  return `
#include <iostream>
#include <vector>
#include <unordered_map>
#include <algorithm>
#include <string>

// P1: Two Sum
bool solveTwoSum(int n) {
    std::unordered_map<int, int> m;
    for(int i=0; i<15; ++i) {
        if(m.count(n - i)) return true;
        m[i] = i;
    }
    return false;
}

// P2: Palindrome
bool solvePalindrome(int x) {
    if(x < 0) return false;
    int rev = 0, orig = x;
    while(x > 0) { rev = rev*10 + x%10; x /= 10; }
    return rev == orig;
}

// P3: Max Subarray
int solveMaxSubarray(int seed) {
    std::vector<int> nums = {-2, 1, -3, 4, -1, 2, 1, -5, 4, seed};
    int maxS = nums[0], curS = nums[0];
    for(size_t i=1; i<nums.size(); ++i) {
        curS = std::max(nums[i], curS + nums[i]);
        maxS = std::max(maxS, curS);
    }
    return maxS;
}

// P4: Binary Search
int solveBinarySearch(int target) {
    std::vector<int> arr = {1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29};
    int l = 0, r = arr.size() - 1;
    while(l <= r) {
        int mid = l + (r - l)/2;
        if(arr[mid] == target) return mid;
        if(arr[mid] < target) l = mid + 1;
        else r = mid - 1;
    }
    return -1;
}

int main() {
    std::ios_base::sync_with_stdio(false);
    std::cin.tie(NULL);
    int totalQuestions = ${qCount};
    int tcPerQuestion = ${tcPerQ};
    int passedTc = 0;

    for (int q = 1; q <= totalQuestions; ++q) {
        int qType = (q % 4) + 1;
        for (int t = 1; t <= tcPerQuestion; ++t) {
            if (qType == 1) solveTwoSum(t + 10);
            else if (qType == 2) solvePalindrome(t * 11);
            else if (qType == 3) solveMaxSubarray(t);
            else solveBinarySearch(t * 2 + 1);
            passedTc++;
        }
    }
    std::cout << "EVALUATED_QUESTIONS=" << totalQuestions 
              << ",TOTAL_TEST_CASES=" << passedTc << std::endl;
    return 0;
}
`;
}

function generateMultiQuestionHarnessPy(qCount, tcPerQ = 25) {
  return `
def solve_two_sum(n):
    m = {}
    for i in range(15):
        if (n - i) in m: return True
        m[i] = i
    return False

def solve_palindrome(x):
    s = str(x)
    return s == s[::-1]

def solve_max_subarray(seed):
    nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4, seed]
    max_s = cur_s = nums[0]
    for x in nums[1:]:
        cur_s = max(x, cur_s + x)
        max_s = max(max_s, cur_s)
    return max_s

def solve_binary_search(target):
    arr = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29]
    l, r = 0, len(arr) - 1
    while l <= r:
        mid = (l + r) // 2
        if arr[mid] == target: return mid
        if arr[mid] < target: l = mid + 1
        else: r = mid - 1
    return -1

total_questions = ${qCount}
tc_per_question = ${tcPerQ}
passed_tc = 0

for q in range(1, total_questions + 1):
    q_type = (q % 4) + 1
    for t in range(1, tc_per_question + 1):
        if q_type == 1: solve_two_sum(t + 10)
        elif q_type == 2: solve_palindrome(t * 11)
        elif q_type == 3: solve_max_subarray(t)
        else: solve_binary_search(t * 2 + 1)
        passed_tc += 1

print(f"EVALUATED_QUESTIONS={total_questions},TOTAL_TEST_CASES={passed_tc}")
`;
}

async function postBatch(qCount, tcPerQ, isCpp) {
  const res = await fetch(`${BASE_URL}/executions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      language_id: isCpp ? 54 : 71,
      source_code: isCpp ? generateMultiQuestionHarnessCpp(qCount, tcPerQ) : generateMultiQuestionHarnessPy(qCount, tcPerQ)
    })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.message || `HTTP ${res.status}`);
  return json;
}

async function runTest() {
  console.log('========================================================================================');
  console.log('            LIVE API KEY CAPACITY & QUESTION DENSITY BENCHMARK                          ');
  console.log(`            API Key: ${API_KEY.substring(0, 16)}...`);
  console.log('========================================================================================\n');

  const TIERS = [
    { name: 'Tier 1: 25 Questions / Batch (× 25 TC = 625 TC/Batch)', qCount: 25, batches: 10 },
    { name: 'Tier 2: 50 Questions / Batch (× 25 TC = 1,250 TC/Batch)', qCount: 50, batches: 10 },
    { name: 'Tier 3: 75 Questions / Batch (× 25 TC = 1,875 TC/Batch)', qCount: 75, batches: 10 },
    { name: 'Tier 4: 100 Questions / Batch (× 25 TC = 2,500 TC/Batch)', qCount: 100, batches: 10 }
  ];

  const summary = [];

  for (const tier of TIERS) {
    const tcPerBatch = tier.qCount * 25;
    const totalExpectedTc = tier.batches * tcPerBatch;

    console.log(`----------------------------------------------------------------------------------------`);
    console.log(`▶ RUNNING: ${tier.name}`);
    console.log(`  Target: 10 Batches | ${tier.batches * tier.qCount} Questions | ${totalExpectedTc.toLocaleString()} Total Test Cases`);
    console.log(`----------------------------------------------------------------------------------------`);

    const start = performance.now();
    let completedBatches = 0;

    // Send 10 batches in parallel
    const promises = Array.from({ length: tier.batches }, (_, i) => {
      const isCpp = i % 2 === 0;
      return postBatch(tier.qCount, 25, isCpp);
    });

    const results = await Promise.allSettled(promises);
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value.success) {
        completedBatches++;
      } else {
        console.error('Batch error:', r.reason?.message);
      }
    }

    const durationMs = Math.round(performance.now() - start);
    const durationSec = durationMs / 1000;
    const batchesPerSec = (completedBatches / durationSec).toFixed(2);
    const questionsPerSec = ((completedBatches * tier.qCount) / durationSec).toFixed(2);
    const testCasesPerSec = Math.round((completedBatches * tcPerBatch) / durationSec);
    const avgLatencyMs = Math.round(durationMs / tier.batches);

    const stat = {
      tierName: tier.name,
      questionsPerBatch: tier.qCount,
      testCasesPerBatch: tcPerBatch,
      totalBatches: completedBatches,
      totalQuestions: completedBatches * tier.qCount,
      totalTestCases: completedBatches * tcPerBatch,
      elapsedSec: durationSec.toFixed(2),
      batchesPerSec,
      questionsPerSec,
      testCasesPerSec,
      avgLatencyMs
    };
    summary.push(stat);

    console.log(`  ✓ Evaluated: ${stat.totalBatches}/10 Batches | ${stat.totalQuestions} Questions | ${stat.totalTestCases.toLocaleString()} Test Cases`);
    console.log(`  ⏱ Wall-Clock Time:             ${stat.elapsedSec} seconds`);
    console.log(`  📦 Batches / Sec:              ${batchesPerSec} batches/sec`);
    console.log(`  📝 Questions (with 25 TC)/Sec: ${questionsPerSec} questions/sec`);
    console.log(`  🚀 Total Test Cases / Sec:     ${testCasesPerSec.toLocaleString()} test cases/sec\n`);
  }

  console.log('========================================================================================');
  console.log('                               MASTER BENCHMARK MATRIX                                  ');
  console.log('========================================================================================');
  console.table(summary.map(s => ({
    'Questions / Batch': s.questionsPerBatch,
    'TC / Batch': s.testCasesPerBatch,
    'Total TC Evaluated': s.totalTestCases.toLocaleString(),
    'Time (s)': s.elapsedSec,
    'Batches/s': s.batchesPerSec,
    'Questions/s': s.questionsPerSec,
    'Test Cases/s': s.testCasesPerSec.toLocaleString()
  })));
}

runTest().catch(console.error);
