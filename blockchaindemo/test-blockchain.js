const Block = require("./Block");
const Blockchain = require("./Blockchain");

console.log("==========区块链测试开始==========");
try {
    // 测试1：测试创世区块
    const genesis = Block.genesis;
    console.log("区块索引:", genesis.index);
    console.log("前一个区块哈希值:", genesis.previousHash);
    console.log("时间戳:", genesis.timestamp);
    console.log("数据:", genesis.data);
    console.log("哈希值:", genesis.hash);
    console.log("nonce值:", genesis.nonce);

    // 测试2：测试初始化区块链
    console.log("\n(2): 测试区块链初始化:++++++++++++++++++++++++++++");
    const blockchain = new Blockchain();
    console.log("--区块链长度:", blockchain.get().length);
    console.log("--最新区块索引: ", blockchain.latestBlock.index);
    console.log("--挖矿难度:", blockchain.difficulty);
    console.log("==========区块链初始化成功==========");

    // 测试3: 哈希难度验证
    console.log("\n(3): 测试哈希难度验证:++++++++++++++++++++++++++++");
    console.log("--当前难度要求: ", blockchain.difficulty, "个前导0");
    const validHash = "000abc123ef";
    const invalidHash = "00123ef";
    console.log(
        "- " + validHash + "是否有效",
        blockchain.isValidHashDifficulty(validHash)
    );
    console.log(
        "- " + invalidHash + "是否有效",
        blockchain.isValidHashDifficulty(invalidHash)
    );

    // 测试4：测试哈希计算
    console.log("\n(4): 测试哈希计算:++++++++++++++++++++++++++++");
    const testHash = blockchain.calculateHash(0, "0", 1234567890, "测试", 0);
    console.log("--计算的哈希值:", testHash);
    console.log("--哈希长度: ", testHash.length, "字符");
    console.log("==========测试哈希计算正常==========");

    // 测试5：挖第一个区块
    console.log("\n(5): 测试挖第一个区块:++++++++++++++++++++++++++++");
    blockchain.mine("第一个测试区块");
    console.log("--挖矿后的索引:", blockchain.latestBlock.index);
    console.log("--挖矿后的数据:", blockchain.latestBlock.data);
    console.log("--挖矿后的哈希值:", blockchain.latestBlock.hash);
    console.log("--挖矿后的nonce值:", blockchain.latestBlock.nonce);
    console.log("--当前区块链的长度: ", blockchain.get().length);
    console.log("==========测试挖第一个区块正常==========");

    // 测试6：挖第二个区块
    console.log("\n(6): 测试挖第二个区块:++++++++++++++++++++++++++++");
    blockchain.mine("第二个测试区块");
    console.log("--挖矿后的索引:", blockchain.latestBlock.index);
    console.log("--挖矿后的数据:", blockchain.latestBlock.data);
    console.log("--挖矿后的哈希值:", blockchain.latestBlock.hash);
    console.log("--挖矿后的nonce值:", blockchain.latestBlock.nonce);
    console.log("--当前区块链的长度: ", blockchain.get().length);
    console.log("==========测试挖第二个区块正常==========");

    // 测试7：区块链验证
    console.log("\n(7): 测试区块链验证:++++++++++++++++++++++++++++");
    const isValid = blockchain.isValidChain(blockchain.get());
    console.log("--区块链是否有效:", isValid);
    console.log("==========测试区块链验证正常==========");

    // 测试8：显示完整的区块链
    console.log("\n(8): 完整区块链信息:++++++++++++++++++++++++++++");
    blockchain.get().forEach((block, indexxxxx) => {
        console.log(`区块${indexxxxx}`);
        console.log(` - 索引: ${block.index}`);
        console.log(` - 前一个区块哈希值: ${block.previousHash}`);
        console.log(` - 数据: ${block.data}`);
        console.log(` - 哈希值: ${block.hash}`);
        console.log(` - nonce值: ${block.nonce}`);
        console.log(` - 时间戳: ${block.timestamp}`);
        console.log(` - 真实时间: ${new Date(block.timestamp).toLocaleString("zh-CN")}`);
        console.log("----------------");
    });

    // 测试9: 测试单个区块验证
    console.log("\n(9): 测试单个区块验证:++++++++++++++++++++++++++++");
    const block1 = blockchain.get()[1];
    const block0 = blockchain.get()[0];
    const isNextBlockValid = blockchain.isValidNextBlock(block1, block0);
    console.log(" - 区块1相对于区块0是否有效:", isNextBlockValid);
    console.log("==========区块全部验证通过==========");

    // 【新增测试10：篡改区块，演示防篡改效果】
    console.log("\n(10): 测试篡改区块数据:++++++++++++++++++++++++++++");
    // 修改第1个区块的数据
    blockchain.get()[1].data = "我篡改了区块数据！";
    const afterTamperValid = blockchain.isValidChain(blockchain.get());
    console.log("--篡改数据之后整条链是否有效：", afterTamperValid);
    console.log("==========篡改检测完成==========");

} catch (error) {
    console.log(error);
}

