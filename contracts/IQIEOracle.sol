// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title IQIEOracle - Interface for QIE's native oracle feeds
 * @notice Integration with QIE's 7 live oracles for enhanced fraud detection
 */
interface IQIEOracle {
    function getLatestPrice(string calldata pair) external view returns (int256 price, uint256 timestamp);
    function getPrice(string calldata pair, uint256 roundId) external view returns (int256 price, uint256 timestamp);
}

/**
 * @title QIEOracleConsumer - Mixin for consuming QIE oracle data
 * @dev Inherit this in QIEShield to leverage oracle price feeds for anomaly detection
 */
abstract contract QIEOracleConsumer {
    // QIE Network Oracle addresses (update for mainnet)
    address public constant QIE_BTC_USD_ORACLE = address(0); // Replace with actual
    address public constant QIE_ETH_USD_ORACLE = address(0);
    address public constant QIE_FOREX_ORACLE = address(0);
    
    event SuspiciousActivityDetected(address indexed user, string reason, uint256 deviation);
    
    /**
     * @notice Check for abnormal transaction patterns using price oracles
     * @dev Detects potential wash trading or manipulation
     */
    function _detectPriceManipulation(
        address user,
        uint256 txValue,
        uint256 expectedUsdValue
    ) internal view returns (bool suspicious, string memory reason) {
        // Implementation would compare tx value against oracle prices
        // to detect suspicious deviations (>50% from market price)
        return (false, "");
    }
}
